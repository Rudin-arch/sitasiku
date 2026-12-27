import { doi } from "./normalize.js";
export function required(ref, style = "apa7") {
  const f = ref.fields ?? {}, errors = {};
  const need = (key, value, label) => { if (!String(value ?? "").trim()) errors[key] = `${label} belum diisi.`; };
  if (ref.type === "regulation") {
    need("kind", f.kind, "Jenis peraturan");
    if (f.kind !== "uud") {
      need("number", f.number, "Nomor");
      need("year", ref.date?.year, "Tahun");
      need("title", ref.title, "Tentang");
    }
    if (["permen", "perda"].includes(f.kind)) need("body", f.body, "Lembaga atau daerah");
    if (f.kind === "other") need("customKind", f.customKind, "Nama jenis");
  } else {
    need("title", ref.title, "Judul");
    if (!ref.noDate && !(style === "ieee" && ref.type === "website")) need("year", ref.date?.year, "Tahun");
    if (ref.type === "thesis" && !ref.authors?.length) need("authors", "", "Penulis");
    if (ref.type === "book") need("publisher", f.publisher, "Penerbit");
    if (ref.type === "journal") need("journal", f.journal, "Nama jurnal");
    if (ref.type === "website") {
      need("site", f.site, "Nama situs");
      need("url", f.url, "URL");
      if (style === "ieee") need("accessDate", f.accessDate, "Tanggal akses");
    }
    if (ref.type === "thesis") {
      need("degree", f.degree, "Jenis karya");
      need("university", f.university, "Universitas");
    }
  }
  if (ref.date?.year && !/^\d{4}$/.test(String(ref.date.year))) errors.year = "Tahun harus empat angka.";
  if (f.doi && !doi(f.doi)) errors.doi = "DOI harus diawali 10.";
  for (const key of ["url"]) if (f[key] && !/^https?:\/\/\S+$/i.test(f[key])) errors[key] = "URL harus dimulai dengan http:// atau https://.";
  if (ref.authors?.some(a => a.kind === "person" ? !a.family : !a.name)) errors.authors = "Lengkapi setiap nama penulis.";
  return errors;
}
export function recommended(ref, style = "apa7") {
  const f = ref.fields ?? {}, result = [];
  if (ref.type === "journal") for (const field of ["volume", "pages", "doi", ...(style === "ieee" ? ["journalAbbrev", "month"] : [])]) if (!((field === "month" ? ref.date?.month : f[field]))) result.push(field);
  if (ref.type === "book" && style === "ieee" && !f.city) result.push("kota penerbit");
  if (ref.type === "thesis" && style === "ieee" && !f.department) result.push("departemen");
  if (ref.type === "thesis" && f.url && style === "apa7" && !f.repository) result.push("repositori");
  if (!ref.authors?.length && ref.type !== "regulation") result.push("penulis");
  if (f.isbn && !validISBN(f.isbn)) result.push("ISBN tidak valid");
  if (ref.date?.year && Number(ref.date.year) > new Date().getFullYear() + 1) result.push("tahun terbit di masa depan");
  if (ref.title && /[\p{L}]/u.test(ref.title) && ref.title === ref.title.toUpperCase()) result.push("judul seluruhnya kapital");
  return result;
}
export function validISBN(value) {
  const isbn = String(value).replace(/[\s-]/g, "");
  if (/^\d{9}[\dX]$/i.test(isbn)) return [...isbn].reduce((sum, char, index) => sum + (char.toUpperCase() === "X" ? 10 : Number(char)) * (10 - index), 0) % 11 === 0;
  if (/^\d{13}$/.test(isbn)) return [...isbn].reduce((sum, char, index) => sum + Number(char) * (index % 2 ? 3 : 1), 0) % 10 === 0;
  return false;
}
