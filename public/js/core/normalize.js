export const clean = value => String(value ?? "").trim().replace(/\s+/g, " ");
export function doi(value) {
  const match = clean(value).match(/10\.\d{4,9}\/[^\s<>"']+/i);
  return match ? match[0].replace(/[.,;:)\]}]+$/, "").toLowerCase() : "";
}
export function pages(value) {
  return clean(value).replace(/(\d)\s*[-–—]\s*(\d)/g, "$1–$2");
}
export function normalizedReference(ref) {
  const fields = Object.fromEntries(Object.entries(ref.fields ?? {}).map(([k, v]) => [k, typeof v === "string" ? clean(v) : v]));
  if (fields.doi) fields.doi = doi(fields.doi);
  if (fields.pages) fields.pages = pages(fields.pages);
  return {
    ...ref, title: clean(ref.title).replace(/^tentang\s+/i, ref.type === "regulation" ? "" : "$&"),
    authors: (ref.authors ?? []).map(a => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, typeof v === "string" ? clean(v) : v]))),
    fields
  };
}
export function sortKey(text) {
  return clean(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s\-']/g, "");
}
