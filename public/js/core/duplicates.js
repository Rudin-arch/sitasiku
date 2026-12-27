import { doi, sortKey } from "./normalize.js";
export function isDuplicate(a, b) {
  if (a.id === b.id) return false;
  const x = a.fields ?? {}, y = b.fields ?? {};
  if (x.doi && y.doi && doi(x.doi) === doi(y.doi)) return true;
  if (x.isbn && y.isbn && x.isbn.replace(/[-\s]/g, "") === y.isbn.replace(/[-\s]/g, "")) return true;
  if (a.type === "regulation" && b.type === "regulation")
    return ["kind", "body", "number"].every(k => sortKey(x[k]) === sortKey(y[k])) && a.date?.year === b.date?.year;
  return !!a.title && sortKey(a.title).replace(/[^\p{L}\p{N}]/gu, "") === sortKey(b.title).replace(/[^\p{L}\p{N}]/gu, "")
    && a.date?.year === b.date?.year && sortKey(a.authors?.[0]?.family ?? a.authors?.[0]?.name) === sortKey(b.authors?.[0]?.family ?? b.authors?.[0]?.name);
}
