import { bibliography, plain } from "./core/bibliography.js";
import { citation } from "./core/citation.js";
import { normalizedReference } from "./core/normalize.js";
import { required, recommended } from "./core/validate.js";
import { isDuplicate } from "./core/duplicates.js";
import { createStore, KEY } from "./io/store.js";
import { backup, parseBackup, mergeLibraries, download, stamp } from "./io/backup.js";
import { copyEntries } from "./io/clipboard.js";
import { lookup } from "./io/crossref.js";
import { makePDF } from "./io/pdf.js";

const $ = id => document.getElementById(id);
const store = createStore();
const profiles = {};
for (const id of ["umum-indonesia", "umum-indonesia-ieee", "internasional-apa7", "internasional-ieee"])
  profiles[id] = await (await fetch(`/js/core/profiles/${id}.json`)).json();
let form = blank(), editing = null, cited = null, activeProfile = {};
function blank(type = "book") {
  return { type, authors: [], title: "", noDate: false, date: { year: "", month: "", day: "" }, fields: { accessDate: new Date().toISOString().slice(0, 10), kind: "uu", degree: "skripsi" } };
}
function profile() {
  const settings = store.get().settings;
  const basic = settings.profileId === "custom" ? settings.custom : profiles[settings.profileId];
  return { ...(basic ?? {}), base: settings.style, language: settings.language, pdf: basic?.pdf ?? profiles["umum-indonesia"].pdf };
}
const text = (tag, value, className) => {
  const node = document.createElement(tag); node.textContent = value;
  if (className) node.className = className;
  return node;
};
function status(message, warn = false) {
  const node = $("notice");
  node.textContent = message; node.hidden = false; node.classList.toggle("warn", warn);
}
function remindBackup() {
  try {
    const backed = Number(localStorage.getItem("sitasiku:backup-revision") ?? 0);
    const deferred = localStorage.getItem("sitasiku:backup-deferred");
    $("backup-reminder").hidden = store.get().revision - backed < 5 || deferred === new Date().toISOString().slice(0, 10);
  } catch { $("backup-reminder").hidden = true; }
}
function addField(key, label, value = "", options = {}) {
  const wrap = text("div", "", "field");
  const lab = text("label", label); lab.htmlFor = "field-" + key; wrap.append(lab);
  let input;
  if (options.select) {
    input = document.createElement("select");
    for (const [v, name] of options.select) { const opt = text("option", name); opt.value = v; input.append(opt); }
  } else {
    input = document.createElement("input"); input.type = options.type ?? "text";
  }
  input.id = "field-" + key; input.dataset.field = key; input.value = value ?? "";
  if (options.placeholder) input.placeholder = options.placeholder;
  const error = text("div", "", "error");
  error.id = "error-" + key; input.setAttribute("aria-describedby", error.id);
  wrap.append(input, error);
  $("fields").append(wrap);
  return input;
}
function checkbox(key, label, checked) {
  const row = text("div", "", "check-field");
  const input = document.createElement("input");
  input.type = "checkbox"; input.id = "field-" + key; input.dataset.field = key; input.checked = !!checked;
  const lab = text("label", label); lab.htmlFor = input.id;
  row.append(input, lab); $("fields").append(row);
  return input;
}
function drawAuthors() {
  $("authors").replaceChildren();
  form.authors.forEach((a, i) => {
    const row = text("div", "", "author-row"), inline = text("div", "", "inline");
    const select = document.createElement("select");
    select.setAttribute("aria-label", `Jenis penulis ${i + 1}`); select.dataset.author = i; select.dataset.part = "kind";
    for (const [value, label] of [["person", "Orang"], ["single", "Satu nama"], ["group", "Lembaga"]]) {
      const opt = text("option", label); opt.value = value; select.append(opt);
    }
    select.value = a.kind; inline.append(select);
    for (const part of a.kind === "person" ? ["given", "family"] : ["name"]) {
      const input = document.createElement("input"); input.value = a[part] ?? "";
      input.placeholder = { given: "Nama depan", family: "Nama belakang", name: a.kind === "group" ? "Nama lembaga" : "Nama tunggal" }[part];
      input.setAttribute("aria-label", `${input.placeholder} penulis ${i + 1}`); input.dataset.author = i; input.dataset.part = part; inline.append(input);
    }
    row.append(inline);
    for (const [label, action] of [["↑", "up"], ["↓", "down"], ["Hapus", "remove"]]) {
      const btn = text("button", label, "text-button"); btn.type = "button"; btn.dataset.authorAction = action; btn.dataset.index = i;
      btn.setAttribute("aria-label", `${label} penulis ${i + 1}`); row.append(btn);
    }
    $("authors").append(row);
  });
}
function drawFields() {
  $("fields").replaceChildren(); $("author-section").hidden = form.type === "regulation";
  const f = form.fields, type = form.type;
  if (type === "regulation") {
    addField("kind", "Jenis peraturan", f.kind, { select: [["uud", "UUD 1945"], ["uu", "Undang-Undang"], ["perppu", "Perppu"], ["pp", "Peraturan Pemerintah"], ["perpres", "Peraturan Presiden"], ["permen", "Peraturan Menteri"], ["perda", "Peraturan Daerah"], ["other", "Lainnya"]] });
    if (f.kind === "other") addField("customKind", "Nama jenis peraturan", f.customKind);
    if (["permen", "perda"].includes(f.kind)) addField("body", "Lembaga / daerah", f.body);
    if (f.kind !== "uud") { addField("number", "Nomor", f.number); addField("year", "Tahun", form.date.year, { type: "number" }); addField("title", "Tentang", form.title); }
    addField("gazetteNumber", "Nomor Lembaran / Berita Negara (opsional)", f.gazette?.number);
    addField("gazetteSupplement", "Nomor Tambahan Lembaran (opsional)", f.gazette?.supplement);
    addField("url", "URL resmi (opsional)", f.url, { type: "url" });
    $("fields").append(text("p", "Cek apakah peraturan ini sudah diubah atau dicabut.", "subtle"));
    return;
  }
  addField("title", "Judul *", form.title);
  if (!(type === "website" && activeProfile.base === "ieee")) {
    addField("year", "Tahun *", form.date.year, { type: "number" });
    checkbox("noDate", "Tanpa tahun (bukan lupa mengisi)", form.noDate);
  } else { addField("year", "Tahun (opsional)", form.date.year, { type: "number" }); checkbox("noDate", "Tanpa tahun", form.noDate); }
  if (type === "book") {
    addField("edition", "Edisi (opsional, angka)", f.edition);
    addField("publisher", "Penerbit *", f.publisher);
    addField("city", "Kota penerbit (disarankan IEEE)", f.city);
    addField("country", "Negara penerbit", f.country);
    addField("isbn", "ISBN (untuk cek ganda)", f.isbn);
    addField("doi", "DOI (opsional)", f.doi);
  } else if (type === "journal") {
    addField("journal", "Nama jurnal *", f.journal);
    addField("journalAbbrev", "Singkatan jurnal (IEEE)", f.journalAbbrev);
    addField("volume", "Volume", f.volume); addField("issue", "Nomor terbitan", f.issue);
    addField("pages", "Halaman / nomor artikel", f.pages);
    addField("month", "Bulan terbit", form.date.month, { select: [["", "Tidak diketahui"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), new Intl.DateTimeFormat("id", { month: "long" }).format(new Date(2024, i, 1))])] });
    addField("doi", "DOI", f.doi);
  } else if (type === "website") {
    addField("site", "Nama situs *", f.site);
    addField("month", "Bulan terbit", form.date.month, { select: [["", "Tidak diketahui"], ...Array.from({ length: 12 }, (_, i) => [String(i + 1), new Intl.DateTimeFormat("id", { month: "long" }).format(new Date(2024, i, 1))])] });
    addField("day", "Tanggal terbit", form.date.day, { type: "number" });
    addField("url", "URL *", f.url, { type: "url" });
    addField("accessDate", "Tanggal akses (wajib IEEE)", f.accessDate, { type: "date" });
    checkbox("changing", "Isi halaman sering berubah (cantumkan tanggal akses di APA)", f.changing);
  } else if (type === "thesis") {
    addField("degree", "Jenis karya *", f.degree, { select: [["skripsi", "Skripsi"], ["tesis", "Tesis"], ["disertasi", "Disertasi"]] });
    addField("university", "Universitas *", f.university);
    addField("department", "Departemen (IEEE)", f.department);
    addField("city", "Kota universitas (IEEE)", f.city);
    addField("country", "Negara universitas (IEEE)", f.country);
    addField("repository", "Repositori", f.repository);
    addField("url", "URL (opsional)", f.url, { type: "url" });
  }
}
function readField(input) {
  const key = input.dataset.field;
  if (!key) return;
  const value = input.type === "checkbox" ? input.checked : input.value;
  if (["title", "noDate"].includes(key)) form[key] = value;
  else if (["year", "month", "day"].includes(key)) form.date[key] = value;
  else if (key.startsWith("gazette")) {
    form.fields.gazette ??= { name: "LN", year: form.date.year };
    form.fields.gazette[key === "gazetteNumber" ? "number" : "supplement"] = value;
  } else form.fields[key] = value;
  if (key === "kind") drawFields();
  preview();
}
function preview() {
  const current = normalizedReference(form);
  const entry = bibliography({ settings: store.get().settings, references: [{ ...current, id: "preview" }], citationOrder: ["preview"] }, activeProfile)[0];
  const node = $("live-preview"); node.replaceChildren();
  for (const segment of entry.segments) node.append(text(segment.italic ? "i" : "span", segment.text));
  $("live-warning").textContent = entry.missing.length ? "Periksa: " + [...new Set(entry.missing)].join(", ") : "";
}
function draw() {
  activeProfile = profile(); const library = store.get(), settings = library.settings;
  $("profile").value = settings.profileId || "none"; $("style").value = settings.style; $("language").value = settings.language;
  const info = $("profile-info"); info.replaceChildren();
  if (settings.profileId === "none") info.append("Tanpa profil. Gunakan APA 7 atau IEEE dan periksa pedoman kampus Anda.");
  else if (settings.profileId === "custom") info.append("Profil Anda sendiri; periksa dengan pedoman kampus.");
  else {
    info.append(`Rangkuman beberapa pedoman. Cek pedoman kampus Anda. Acuan: ${activeProfile.guideline?.title ?? ""} (${activeProfile.guideline?.year ?? "tanpa tahun"}). Diperiksa 26 Desember 2026. Perbedaan: ${activeProfile.language === "id" ? "istilah Indonesia; " : ""}${activeProfile.base === "ieee" ? "urutan kutipan; " : "urutan abjad; "}${activeProfile.regulation?.placement === "mixed" ? "peraturan dicampur." : "peraturan dipisah."} `);
    const link = text("a", "Lihat pedoman ↗"); link.href = activeProfile.guideline?.url?.startsWith("http") ? activeProfile.guideline.url : "/pedoman.html"; link.rel = "noopener noreferrer"; link.target = "_blank"; info.append(link);
  }
  const entries = bibliography(library, activeProfile);
  $("print-title").textContent = activeProfile.listTitle ?? "DAFTAR PUSTAKA";
  $("count").textContent = entries.length; $("empty").hidden = !!entries.length;
  for (const id of ["copy-all", "pdf", "print"]) $(id).disabled = !entries.length;
  $("list").replaceChildren();
  for (const entry of entries) {
    if (entry.sectionStart) $("list").append(text("h3", "Peraturan Perundang-undangan", "law-heading"));
    const card = text("article", "", "reference-item"), p = text("p", "", "reference-text");
    for (const segment of entry.segments) p.append(text(segment.italic ? "i" : "span", segment.text));
    card.append(p);
    if (entry.missing.length) card.append(text("div", "Periksa: " + [...new Set(entry.missing)].join(", "), "tags"));
    if (entry.ref.lastCopiedCitation) {
      const current = citation(entry, activeProfile);
      if (current !== entry.ref.lastCopiedCitation) card.append(text("div", `Kutipan berubah dari ${entry.ref.lastCopiedCitation} menjadi ${current}. Perbarui di dokumen Anda.`, "tags"));
    }
    const same = entries.find(e => e.ref.id !== entry.ref.id && citation(e, activeProfile) === citation(entry, activeProfile));
    if (same) card.append(text("div", `Kutipan ini bisa tertukar dengan "${same.ref.title}".`, "tags"));
    const controls = text("div", "", "controls");
    for (const [label, action] of [["Kutip", "cite"], ["Edit", "edit"], ["Hapus", "delete"], ...(settings.style === "ieee" ? [["↑ Naik", "up"], ["↓ Turun", "down"]] : [])]) {
      const button = text("button", label); button.type = "button"; button.dataset.action = action; button.dataset.id = entry.ref.id; controls.append(button);
    }
    card.append(controls); $("list").append(card);
  }
  drawFields(); preview(); remindBackup();
}
function validateOnForm(ref) {
  for (const el of document.querySelectorAll("[aria-invalid]")) el.removeAttribute("aria-invalid");
  for (const el of document.querySelectorAll(".field .error")) el.textContent = "";
  $("error-authors").textContent = "";
  const errors = required(ref, activeProfile.base);
  if (Object.keys(errors).length) {
    for (const [key, message] of Object.entries(errors)) {
      const field = $("field-" + key);
      if (field) { field.setAttribute("aria-invalid", "true"); field.parentElement.querySelector(".error").textContent = message; }
      if (key === "authors") $("error-authors").textContent = message;
    }
    ($("field-" + Object.keys(errors)[0]) ?? $("add-author")).focus();
    status("Lengkapi isian wajib yang ditandai.", true); return false;
  }
  return true;
}
$("reference-form").addEventListener("input", e => readField(e.target));
$("reference-form").addEventListener("change", e => readField(e.target));
$("type").addEventListener("change", e => { form.type = e.target.value; drawFields(); preview(); });
$("authors").addEventListener("input", e => {
  const { author, part } = e.target.dataset;
  if (author !== undefined && part !== "kind") { form.authors[Number(author)][part] = e.target.value; preview(); }
});
$("authors").addEventListener("change", e => {
  const { author, part } = e.target.dataset;
  if (part === "kind") { form.authors[Number(author)] = { kind: e.target.value, ...(e.target.value === "person" ? { given: "", family: "" } : { name: "" }) }; drawAuthors(); preview(); }
});
$("authors").addEventListener("click", e => {
  const action = e.target.dataset.authorAction, i = Number(e.target.dataset.index);
  if (!action) return;
  if (action === "remove") form.authors.splice(i, 1);
  else { const target = i + (action === "up" ? -1 : 1); if (target < 0 || target >= form.authors.length) return; [form.authors[i], form.authors[target]] = [form.authors[target], form.authors[i]]; }
  drawAuthors(); preview();
});
$("add-author").addEventListener("click", () => { form.authors.push({ kind: "person", given: "", family: "" }); drawAuthors(); $("authors").lastElementChild.querySelector("input").focus(); });
$("reference-form").addEventListener("submit", e => {
  e.preventDefault(); const ref = normalizedReference(form);
  if (!validateOnForm(ref)) return;
  const duplicate = store.get().references.find(r => isDuplicate({ ...ref, id: editing }, r));
  if (duplicate && !confirm(`Sumber ini mirip dengan "${duplicate.title}" yang sudah ada. Tetap simpan?`)) return;
  const now = new Date().toISOString(), id = editing ?? crypto.randomUUID();
  store.update(lib => {
    const old = lib.references.find(r => r.id === id);
    const next = { ...ref, id, createdAt: old?.createdAt ?? now, updatedAt: now, lastCopiedCitation: old?.lastCopiedCitation ?? "" };
    if (old) lib.references[lib.references.indexOf(old)] = next;
    else { lib.references.push(next); lib.citationOrder.push(id); }
  });
  if (store.get().references.length === 1) navigator.storage?.persist?.().catch(() => {});
  status(editing ? "Referensi diperbarui." : "Referensi ditambahkan.");
  editing = null; form = blank(form.type); $("cancel-edit").hidden = true; $("form-heading").textContent = "Tambah sumber"; draw(); drawAuthors();
});
$("cancel-edit").addEventListener("click", () => { editing = null; form = blank(); $("type").value = form.type; $("cancel-edit").hidden = true; $("form-heading").textContent = "Tambah sumber"; drawFields(); drawAuthors(); preview(); });
$("list").addEventListener("click", e => {
  const { action, id } = e.target.dataset; if (!action) return;
  const lib = store.get(), ref = lib.references.find(r => r.id === id);
  if (action === "edit") { editing = id; form = structuredClone(ref); $("type").value = form.type; $("cancel-edit").hidden = false; $("form-heading").textContent = "Edit sumber"; drawFields(); drawAuthors(); preview(); document.querySelector(".editor").scrollIntoView({ behavior: "smooth" }); return; }
  if (action === "delete") {
    if (!confirm(`Hapus "${ref.title}" dari daftar?`)) return;
    store.update(l => { l.references = l.references.filter(r => r.id !== id); l.citationOrder = l.citationOrder.filter(n => n !== id); }); draw(); return;
  }
  if (action === "up" || action === "down") {
    store.update(l => { const i = l.citationOrder.indexOf(id), j = i + (action === "up" ? -1 : 1); if (j >= 0 && j < l.citationOrder.length) [l.citationOrder[i], l.citationOrder[j]] = [l.citationOrder[j], l.citationOrder[i]]; }); draw(); return;
  }
  if (action === "cite") { cited = id; $("cite-locator").value = ""; drawCite(); $("cite-dialog").showModal(); }
});
function drawCite() {
  const entry = bibliography(store.get(), activeProfile).find(e => e.ref.id === cited);
  for (const kind of ["parenthetical", "narrative"]) $("cite-" + kind).textContent = citation(entry, activeProfile, kind, $("cite-locator").value.trim());
}
$("cite-locator").addEventListener("input", drawCite);
for (const kind of ["parenthetical", "narrative"]) $("copy-" + kind).addEventListener("click", async () => {
  const entry = bibliography(store.get(), activeProfile).find(e => e.ref.id === cited), value = citation(entry, activeProfile, kind, $("cite-locator").value.trim());
  try { await navigator.clipboard.writeText(value); store.update(lib => { lib.references.find(r => r.id === cited).lastCopiedCitation = citation(entry, activeProfile); }); status(`Kutipan disalin: ${value}`); draw(); }
  catch { status("Salin tidak diizinkan browser. Pilih teks kutipan dan salin manual.", true); }
});
$("close-cite").addEventListener("click", () => $("cite-dialog").close());
for (const key of ["profile", "style", "language"]) $(key).addEventListener("change", e => {
  store.update(lib => {
    if (key === "profile") {
      lib.settings.profileId = e.target.value;
      const p = profiles[e.target.value] ?? lib.settings.custom;
      if (p) { lib.settings.style = p.base; lib.settings.language = p.language; }
    } else { lib.settings[key] = e.target.value; lib.settings.profileId = "none"; }
  }); draw();
});
$("find-doi").addEventListener("click", async () => {
  const input = $("doi-search").value, button = $("find-doi");
  if (!input.trim()) { status("Isi DOI lebih dulu.", true); return; }
  if ((form.title || form.authors.length) && !confirm("Ganti isian yang ada dengan data dari DOI?")) return;
  button.disabled = true; button.textContent = "Mencari…";
  try {
    const found = await lookup(input);
    form = { ...blank(found.type), ...found, fields: { ...blank(found.type).fields, ...found.fields } };
    $("type").value = found.type; drawFields(); drawAuthors(); preview();
    status("Data terisi dari Crossref. Periksa dulu sebelum menyimpan.");
  } catch (error) {
    form.fields.doi = input.match(/10\.\d{4,9}\/\S+/)?.[0]?.replace(/[.,;:]+$/, "") ?? form.fields.doi;
    status(error.message || "Pencarian gagal. Isi manual.", true);
  } finally { button.disabled = false; button.textContent = "Cari DOI"; }
});
$("copy-all").addEventListener("click", async () => {
  const entries = bibliography(store.get(), activeProfile);
  const success = await copyEntries(entries, $("manual-copy"));
  $("manual-copy").hidden = success;
  status(success ? `${entries.length} referensi disalin. Tempel di Word.` : "Browser tidak mengizinkan salin otomatis. Teks di bawah sudah dipilih; tekan Ctrl+C.", !success);
});
$("print").addEventListener("click", () => window.print());
$("pdf").addEventListener("click", async () => {
  const button = $("pdf"); button.disabled = true; status("Menyiapkan PDF…");
  try { await makePDF(bibliography(store.get(), activeProfile), activeProfile); status("PDF berhasil diunduh."); }
  catch (error) { status(`${error.message} Gunakan tombol Cetak lewat browser untuk menyimpan PDF.`, true); }
  finally { button.disabled = false; }
});
function downloadBackup() {
  backup(store.get());
  try { localStorage.setItem("sitasiku:backup-revision", String(store.get().revision)); } catch { /* private mode */ }
  $("backup-reminder").hidden = true;
}
$("backup").addEventListener("click", downloadBackup);
$("backup-now").addEventListener("click", downloadBackup);
$("backup-later").addEventListener("click", () => {
  try { localStorage.setItem("sitasiku:backup-deferred", new Date().toISOString().slice(0, 10)); } catch { /* private mode */ }
  $("backup-reminder").hidden = true;
});
$("restore").addEventListener("change", async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const imported = await parseBackup(file);
    const mode = prompt("Pulihkan cadangan: ketik GABUNG untuk gabungkan, GANTI untuk ganti semua. Batal jika tidak yakin.", "GABUNG")?.toUpperCase();
    if (mode !== "GABUNG" && mode !== "GANTI") return;
    store.replace(mode === "GABUNG" ? mergeLibraries(store.get(), imported) : imported);
    status("Cadangan berhasil dipulihkan."); draw(); drawAuthors();
  } catch { status("File ini bukan cadangan yang valid. Daftar Anda tidak berubah.", true); }
  finally { e.target.value = ""; }
});
$("customize").addEventListener("click", () => {
  const p = activeProfile, pdf = p.pdf, terms = p.terms ?? {};
  $("setting-and").value = terms.andParenthetical ?? "&"; $("setting-etal").value = terms.etAl ?? (p.language === "en" ? "et al." : "dkk.");
  $("setting-etal-comma").value = String(!!p.etAlComma);
  $("setting-placement").value = p.regulation?.placement ?? "mixed"; $("setting-law-author").value = p.regulation?.author ?? "";
  $("setting-title").value = p.listTitle ?? "DAFTAR PUSTAKA";
  for (const key of ["top", "left", "right", "bottom"]) $("pdf-" + key).value = pdf.marginsCm[key];
  $("pdf-paper").value = pdf.paper; $("pdf-font").value = pdf.fontSize; $("pdf-spacing").value = pdf.lineSpacing; $("pdf-gap").value = pdf.entryGap; $("pdf-page").value = pdf.pageStart ?? 1;
  $("custom-dialog").showModal();
});
$("save-custom").addEventListener("click", () => {
  const margins = Object.fromEntries(["top", "left", "right", "bottom"].map(key => [key, Number($("pdf-" + key).value)]));
  if (Object.values(margins).some(v => v < 1 || v > 6 || !Number.isFinite(v))) { status("Margin harus 1–6 cm.", true); return; }
  store.update(lib => {
    lib.settings.custom = {
      ...activeProfile, id: "custom", name: "Profil saya", base: lib.settings.style, language: lib.settings.language, etAlComma: $("setting-etal-comma").value === "true",
      terms: { ...activeProfile.terms, andParenthetical: $("setting-and").value, etAl: $("setting-etal").value },
      regulation: { ...activeProfile.regulation, placement: $("setting-placement").value, author: $("setting-law-author").value || null },
      listTitle: $("setting-title").value.trim(),
      pdf: { paper: $("pdf-paper").value, marginsCm: margins, fontSize: Number($("pdf-font").value), lineSpacing: Number($("pdf-spacing").value), entryGap: Number($("pdf-gap").value), pageStart: Number($("pdf-page").value) }
    };
    lib.settings.profileId = "custom";
  });
  $("custom-dialog").close(); draw(); status("Profil saya tersimpan.");
});
$("reset-custom").addEventListener("click", () => { store.update(lib => { lib.settings.custom = null; lib.settings.profileId = "umum-indonesia"; lib.settings.style = "apa7"; lib.settings.language = "id"; }); $("custom-dialog").close(); draw(); });
$("close-custom").addEventListener("click", () => $("custom-dialog").close());
window.addEventListener("storage", e => { if (e.key === KEY) { store.sync(); draw(); status("Daftar diperbarui dari tab lain."); } });
draw(); drawAuthors();
if (store.corrupt()) {
  $("corrupt-actions").hidden = false;
  for (const id of ["save", "restore", "profile", "style", "language"]) $(id).disabled = true;
  status("Daftar tersimpan tidak bisa dibaca. Unduh salinannya sebelum memulai daftar baru.", true);
}
else if (!store.available()) status("Browser ini tidak menyimpan daftar. Cadangkan sebelum menutup halaman.", true);
$("download-corrupt").addEventListener("click", () => download(new Blob([store.corruptRaw()], { type: "text/plain" }), `sitasiku-data-rusak-${stamp()}.txt`));
$("clear-corrupt").addEventListener("click", () => {
  if (!confirm("Mulai daftar baru? Pastikan data rusak sudah diunduh jika ingin menyimpannya.")) return;
  store.clearCorrupt(); $("corrupt-actions").hidden = true;
  for (const id of ["save", "restore", "profile", "style", "language"]) $(id).disabled = false;
  status("Daftar baru siap digunakan.");
});
