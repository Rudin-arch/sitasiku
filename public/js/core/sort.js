import { authorLabel } from "./names.js";
import { hierarchy, regulationName } from "./regulation.js";
import { sortKey } from "./normalize.js";
function authorKeys(ref) {
  if (!ref.authors?.length) return [sortKey((ref.type === "regulation" ? regulationName(ref) : ref.title).replace(/^(A|An|The)\s+/i, ""))];
  return ref.authors.map(a => sortKey(authorLabel(a)) + (a.kind === "person" ? sortKey(a.given) : ""));
}
export function compareAPA(a, b) {
  if (a.type === "regulation" && b.type === "regulation" && a.fields.kind === b.fields.kind) {
    const year = (a.date?.year ?? 1945) - (b.date?.year ?? 1945);
    if (year) return year;
    const number = Number(a.fields.number) - Number(b.fields.number);
    if (Number.isFinite(number) && number) return number;
  }
  const aa = authorKeys(a), bb = authorKeys(b);
  for (let i = 0; i < Math.min(aa.length, bb.length); i++) {
    const difference = aa[i].localeCompare(bb[i], "en");
    if (difference) return difference;
  }
  if (aa.length !== bb.length) return aa.length - bb.length;
  const year = (a.noDate ? -1 : Number(a.date?.year ?? -1)) - (b.noDate ? -1 : Number(b.date?.year ?? -1));
  if (year) return year;
  for (const key of ["month", "day"]) {
    const difference = Number(a.date?.[key] ?? 0) - Number(b.date?.[key] ?? 0);
    if (difference) return difference;
  }
  return sortKey(a.title).localeCompare(sortKey(b.title), "en");
}
export function ordered(refs, order = [], style = "apa7", profile = {}) {
  const entries = [...refs];
  if (style === "ieee") entries.sort((a, b) => (order.indexOf(a.id) < 0 ? Infinity : order.indexOf(a.id)) - (order.indexOf(b.id) < 0 ? Infinity : order.indexOf(b.id)));
  else entries.sort(compareAPA);
  if (profile.regulation?.placement === "separate") {
    const normal = entries.filter(r => r.type !== "regulation");
    const laws = entries.filter(r => r.type === "regulation").sort((a, b) =>
      (hierarchy[a.fields.kind] ?? 7) - (hierarchy[b.fields.kind] ?? 7) || (a.date?.year ?? 1945) - (b.date?.year ?? 1945) || Number(a.fields.number ?? 0) - Number(b.fields.number ?? 0));
    return [...normal, ...laws];
  }
  return entries;
}
export function suffixes(refs, order = []) {
  const result = {};
  for (const ref of refs) {
    if (ref.type === "regulation") continue;
    const matches = refs.filter(r => r.type !== "regulation" && JSON.stringify(r.authors) === JSON.stringify(ref.authors) && r.date?.year === ref.date?.year && r.noDate === ref.noDate);
    if (matches.length > 1) {
      const position = matches.findIndex(r => r.id === ref.id);
      result[ref.id] = String.fromCharCode(97 + position);
    }
  }
  return result;
}
