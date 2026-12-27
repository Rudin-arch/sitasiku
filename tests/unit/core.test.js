import test from "node:test";
import assert from "node:assert/strict";
import { bibliography, plain } from "../../public/js/core/bibliography.js";
import { citation } from "../../public/js/core/citation.js";
import { doi, pages } from "../../public/js/core/normalize.js";
import { isDuplicate } from "../../public/js/core/duplicates.js";
import { mapCrossref } from "../../public/js/core/crossref-map.js";
import { required } from "../../public/js/core/validate.js";
import { createStore, emptyLibrary } from "../../public/js/io/store.js";
const person = (given, family) => ({ kind: "person", given, family });
const ref = (type, title, fields = {}, authors = [], year = 2021, id = title) => ({ id, type, title, authors, date: { year }, fields });
const lib = (references, style = "apa7", language = "en") => ({ settings: { style, language }, references, citationOrder: references.map(r => r.id) });
const output = (r, style = "apa7", language = "en") => plain(bibliography(lib([r], style, language), { base: style, language })[0].segments);
test("A-01 dan I-01: jurnal, dua penulis", () => {
  const r = ref("journal", "Pola belajar mahasiswa", { journal: "Jurnal Contoh", journalAbbrev: "J. Contoh", volume: "8", issue: "2", pages: "101–115", doi: "10.1234/contoh.2021.001" }, [person("Budi", "Santoso"), person("Andi", "Wijaya")]);
  r.date.month = 4;
  assert.equal(output(r), "Santoso, B., & Wijaya, A. (2021). Pola belajar mahasiswa. Jurnal Contoh, 8(2), 101–115. https://doi.org/10.1234/contoh.2021.001");
  assert.equal(output(r, "ieee"), '[1]\tB. Santoso and A. Wijaya, "Pola belajar mahasiswa," J. Contoh, vol. 8, no. 2, pp. 101–115, Apr. 2021, doi: 10.1234/contoh.2021.001.');
  const entry = bibliography(lib([r]))[0];
  assert.deepEqual(entry.segments.filter(s => s.italic).map(s => s.text), ["Jurnal Contoh", "8"]);
});
test("A-02, I-02, T-02: buku edisi", () => {
  const r = ref("book", "Dasar statistika", { edition: "2", publisher: "Penerbit Contoh", city: "Bandung", country: "Indonesia" }, [person("Rizky Dwi", "Pratama")], 2019);
  assert.equal(output(r), "Pratama, R. D. (2019). Dasar statistika (2nd ed.). Penerbit Contoh.");
  assert.equal(output(r, "apa7", "id"), "Pratama, R. D. (2019). Dasar statistika (Edisi ke-2). Penerbit Contoh.");
  assert.equal(output(r, "ieee"), "[1]\tR. D. Pratama, Dasar statistika, 2nd ed. Bandung, Indonesia: Penerbit Contoh, 2019.");
  assert.deepEqual(bibliography(lib([r]))[0].segments.filter(s => s.italic).map(s => s.text), ["Dasar statistika"]);
});
test("A-03 sampai A-07: nama tunggal, website, tesis, tanda tanya", () => {
  assert.equal(output(ref("book", "Metode penelitian", { publisher: "Penerbit Contoh" }, [{ kind: "single", name: "Suharti" }], 2020)), "Suharti. (2020). Metode penelitian. Penerbit Contoh.");
  const web = ref("website", "Panduan data terbuka", { site: "Lembaga Contoh", url: "https://example.com/panduan" }, [{ kind: "group", name: "Lembaga Contoh" }], 2024);
  web.date.month = 3; web.date.day = 5;
  assert.equal(output(web), "Lembaga Contoh. (2024, March 5). Panduan data terbuka. https://example.com/panduan");
  assert.equal(output(web, "apa7", "id"), "Lembaga Contoh. (2024, 5 Maret). Panduan data terbuka. https://example.com/panduan");
  web.fields.accessDate = "2026-12-26";
  assert.equal(output(web, "ieee"), '[1]\tLembaga Contoh. "Panduan data terbuka." Lembaga Contoh. Accessed: Dec. 26, 2026. [Online]. Available: https://example.com/panduan');
  const anonymous = ref("website", "Cara membaca grafik", { site: "Situs Contoh", url: "https://example.com/grafik" }, [], null);
  anonymous.noDate = true;
  assert.equal(output(anonymous), "Cara membaca grafik. (n.d.). Situs Contoh. https://example.com/grafik");
  const thesis = ref("thesis", "Analisis jaringan kampus", { degree: "tesis", university: "Universitas Contoh", repository: "Repositori Contoh", url: "https://example.com/tesis" }, [person("Dewi", "Lestari")], 2022);
  assert.equal(output(thesis, "apa7", "id"), "Lestari, D. (2022). Analisis jaringan kampus [Tesis, Universitas Contoh]. Repositori Contoh. https://example.com/tesis");
  assert.equal(output(ref("book", "Apa itu data?", { publisher: "Penerbit Contoh" }, [person("S", "Hadi")], 2018)), "Hadi, S. (2018). Apa itu data? Penerbit Contoh.");
});
test("P-01 sampai P-04 dan urutan nomor peraturan", () => {
  const law = ref("regulation", "Pembentukan Peraturan Perundang-undangan", { kind: "uu", number: "12", gazette: { name: "LN", year: 2011, number: "82", supplement: "5234" }, url: "https://example.com/uu" }, [], 2011);
  const apa = bibliography(lib([law]), { base: "apa7", language: "id", regulation: { showGazette: true } })[0];
  assert.equal(plain(apa.segments), "Undang-Undang Republik Indonesia Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan. Lembaran Negara Republik Indonesia Tahun 2011 Nomor 82, Tambahan Lembaran Negara Republik Indonesia Nomor 5234. https://example.com/uu");
  assert.equal(output(law, "ieee"), "[1]\tUndang-Undang Republik Indonesia Nomor 12 Tahun 2011 tentang Pembentukan Peraturan Perundang-undangan. [Online]. Available: https://example.com/uu");
  assert.equal(output(ref("regulation", "Data Terbuka", { kind: "permen", body: "Contoh", number: "3" }, [], 2020)), "Peraturan Menteri Contoh Nomor 3 Tahun 2020 tentang Data Terbuka.");
  assert.equal(output(ref("regulation", "", { kind: "uud" }, [], 1945)), "Undang-Undang Dasar Negara Republik Indonesia Tahun 1945.");
  assert.equal(citation(apa, { base: "apa7", language: "id" }, "parenthetical", "7"), "(Undang-Undang Republik Indonesia Nomor 12 Tahun 2011, Pasal 7)");
  const earlier = ref("regulation", "Lain", { kind: "uu", number: "9" }, [], 2011);
  assert.equal(bibliography(lib([law, earlier]))[0].ref.id, earlier.id);
});
test("urutan APA dan akhiran tahun", () => {
  const authors = [person("Budi", "Santoso")];
  const list = [
    ref("book", "Pola", { publisher: "P" }, authors, 2021),
    ref("book", "Analisis", { publisher: "P" }, authors, 2021),
    ref("book", "Bersama", { publisher: "P" }, [...authors, person("Andi", "Wijaya")], 2015),
    ref("book", "Lama", { publisher: "P" }, authors, 2019),
    ref("book", "Tak bertahun", { publisher: "P" }, authors, null),
    ref("book", "Lain", { publisher: "P" }, [person("Dani", "Santoso")], 2010)
  ];
  list[4].noDate = true;
  const result = bibliography(lib(list));
  assert.deepEqual(result.map(e => e.ref.title), ["Tak bertahun", "Lama", "Analisis", "Pola", "Bersama", "Lain"]);
  assert.equal(result[2].yearSuffix, "a");
  assert.equal(result[3].yearSuffix, "b");
  assert.equal(citation(result[2], { base: "apa7", language: "id" }), "(Santoso, 2021a)");
});
test("A-08 dan I-05: batas jumlah penulis", () => {
  const authors = Array.from({ length: 21 }, (_, i) => person("Budi", `Nama${String(i + 1).padStart(2, "0")}`));
  const r = ref("journal", "Judul", { journal: "Jurnal" }, authors);
  const apa = output(r);
  assert.match(apa, /Nama19, B\., \. \. \., Nama21, B\. \(2021\)/);
  assert.doesNotMatch(apa, /Nama20/);
  const ieee = bibliography(lib([r], "ieee"), { base: "ieee", language: "en" })[0];
  assert.match(plain(ieee.segments), /^\[1\]\tB\. Nama01 et al\.,/);
  assert.ok(ieee.segments.some(segment => segment.italic && segment.text === "et al."));
});
test("validasi, DOI, ganda, dan pemetaan Crossref aman", () => {
  assert.equal(doi("https://doi.org/10.1234/ABC."), "10.1234/abc");
  assert.equal(pages("101-115"), "101–115");
  assert.ok(required(ref("book", "", {})).title);
  assert.match(output(ref("book", "", { publisher: "" }, [], null)), /\[judul\]\. \(\[tahun\]\)/);
  assert.ok(isDuplicate(ref("journal", "A", { doi: "10.1234/x" }, [], 2020, "1"), ref("journal", "B", { doi: "https://doi.org/10.1234/X" }, [], 2021, "2")));
  const mapped = mapCrossref({ type: "journal-article", title: ["<b>Judul</b>"], author: [{ family: "Suharti" }], issued: { "date-parts": [[2022, 1]] }, "article-number": "e31" }, "10.1234/abc");
  assert.equal(mapped.title, "Judul"); assert.equal(mapped.authors[0].kind, "single"); assert.equal(mapped.fields.pages, "e31");
  assert.throws(() => mapCrossref({ type: "proceedings-article" }, "10.1234/a"), /belum didukung/);
});
test("penyimpanan: revisi tab lain tidak tertimpa", () => {
  const mem = new Map();
  const storage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const first = createStore(storage), second = createStore(storage);
  first.update(lib => lib.references.push(ref("book", "A", {}, [], 2020)));
  second.update(lib => lib.references.push(ref("book", "B", {}, [], 2021)));
  assert.equal(createStore(storage).get().references.length, 2);
  assert.equal(emptyLibrary().schemaVersion, 1);
});
test("data tersimpan rusak tidak ditimpa diam-diam", () => {
  const mem = new Map([["sitasiku:library", "{rusak"]]);
  const storage = { getItem: key => mem.get(key) ?? null, setItem: (key, value) => mem.set(key, value), removeItem: key => mem.delete(key) };
  const store = createStore(storage);
  assert.equal(store.corrupt(), true);
  assert.equal(store.corruptRaw(), "{rusak");
  assert.throws(() => store.update(lib => lib.references.push({})), /rusak/);
  assert.equal(mem.get("sitasiku:library"), "{rusak");
  store.clearCorrupt();
  assert.equal(store.corrupt(), false);
});
