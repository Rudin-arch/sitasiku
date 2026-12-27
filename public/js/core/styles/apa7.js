import { authorList } from "../names.js";
import { regulationName } from "../regulation.js";
import { recommended, required } from "../validate.js";
import { clean } from "../normalize.js";

const seg = (text, italic = false) => ({ text: String(text), ...(italic ? { italic: true } : {}) });
const end = text => /[.!?]$/.test(text) ? text : text + ".";
const final = (parts, missing) => ({ segments: parts.filter(p => p.text), missing });
function date(ref, terms, suffix) {
  if (ref.noDate) return terms.noDate + (suffix ? "-" + suffix : "");
  if (!ref.date?.year) return "[tahun]";
  let text = String(ref.date.year) + suffix;
  if (ref.type === "website" && ref.date.month) {
    text += terms.months[ref.date.month - 1] ? (terms.noDate === "t.t." ? `, ${ref.date.day ? ref.date.day + " " : ""}${terms.months[ref.date.month - 1]}` : `, ${terms.months[ref.date.month - 1]}${ref.date.day ? " " + ref.date.day : ""}`) : "";
  }
  return text;
}
export function format(ref, ctx = {}) {
  const terms = ctx.terms, f = ref.fields ?? {}, parts = [], missing = Object.keys(required(ref, "apa7")).concat(recommended(ref, "apa7"));
  const put = (text, italic) => { if (text) parts.push(seg(text, italic)); };
  if (ref.type === "regulation") {
    const name = regulationName(ref);
    if (ctx.profile?.regulation?.author) put(`${ctx.profile.regulation.author}. (${ref.date?.year ?? 1945}). `);
    put(name, true); put(".");
    if (ctx.profile?.regulation?.showGazette !== false && f.gazette?.number) {
      const label = f.gazette.name === "BN" ? "Berita Negara" : "Lembaran Negara";
      put(` ${label} Republik Indonesia Tahun ${f.gazette.year ?? ref.date?.year} Nomor ${f.gazette.number}`);
      if (f.gazette.supplement) put(`, Tambahan Lembaran Negara Republik Indonesia Nomor ${f.gazette.supplement}`);
      put(".");
    }
    if (f.url) put(` ${f.url}`);
    return final(parts, missing);
  }
  const authors = authorList(ref.authors, "apa7", terms);
  if (authors) put(end(authors) + " ");
  else {
    put(ref.title || "[judul]", ref.type !== "journal"); put(/[.!?]$/.test(ref.title || "") ? "" : ".");
    put(" ");
  }
  put(`(${date(ref, terms, ctx.yearSuffix ?? "")}).${authors ? " " : ""}`);
  if (authors) { put(ref.title || "[judul]", ref.type !== "journal"); if (!/[.!?]$/.test(ref.title || "")) put("."); }
  const url = f.doi ? `https://doi.org/${f.doi}` : f.url;
  if (ref.type === "book") {
    if (f.edition) {
      const last = parts.at(-1); if (last?.text === ".") parts.pop();
      put(` (${terms.noDate === "t.t." ? `Edisi ke-${f.edition}` : `${f.edition}${/^\d+$/.test(f.edition) ? ({ 1: "st", 2: "nd", 3: "rd" }[Number(f.edition) % 10] ?? "th") : ""} ed.`}).`);
    }
    put(` ${end(f.publisher || "[penerbit]")}`);
    if (url) put(` ${url}`);
  } else if (ref.type === "journal") {
    put(" "); put(f.journal || "[jurnal]", true);
    if (f.volume) { put(", "); put(f.volume, true); }
    if (f.issue) put(`(${f.issue})`);
    if (f.pages) put(`, ${f.pages}`);
    put(".");
    if (url) put(` ${url}`);
  } else if (ref.type === "website") {
    if (f.site && clean(f.site).toLowerCase() !== clean(ref.authors?.[0]?.name).toLowerCase()) put(` ${end(f.site)}`);
    if (f.changing && f.accessDate) {
      const [year, month, day] = f.accessDate.split("-").map(Number);
      const access = terms.noDate === "t.t." ? `${day} ${terms.months[month - 1]} ${year}` : `${terms.months[month - 1]} ${day}, ${year}`;
      put(` ${terms.retrieved} ${access}, ${terms.from} ${f.url || "[URL]"}`);
    } else if (url) put(` ${url}`);
  } else if (ref.type === "thesis") {
    if (authors && parts.at(-1)?.text === ".") parts.pop();
    const degree = terms.thesis[f.degree] ?? terms.thesis.tesis;
    if (f.url || f.repository) {
      put(` [${degree}, ${f.university || "[universitas]"}].`);
      if (f.repository) put(` ${end(f.repository)}`);
      if (url) put(` ${url}`);
    } else {
      put(` [${terms.noDate === "t.t." ? degree + " tidak dipublikasikan" : terms.unpublished + " " + degree.toLowerCase()}]. ${end(f.university || "[universitas]")}`);
    }
  }
  return final(parts, missing);
}
export const apa7 = { id: "apa7", label: "APA (edisi 7)", ordering: "alphabetical", numbering: null, yearSuffix: true, citation: "author-date", format };
