import { clean } from "./normalize.js";
export function initials(given) {
  return clean(given).split(/\s+/).filter(Boolean).map(part =>
    part.split("-").map(s => (s[0] ?? "").toUpperCase() + ".").join("-")
  ).join(" ");
}
export function apaName(a) {
  if (!a) return "";
  if (a.kind !== "person") return clean(a.name);
  const start = clean(a.family);
  return start + (a.given ? ", " + initials(a.given) : "");
}
export function ieeeName(a) {
  if (!a) return "";
  if (a.kind !== "person") return clean(a.name);
  return [initials(a.given), clean(a.family)].filter(Boolean).join(" ");
}
export function authorLabel(a) {
  return a?.kind === "person" ? clean(a.family) : clean(a?.name);
}
export function authorList(authors = [], style, terms) {
  if (!authors.length) return "";
  const ieee = style === "ieee";
  const names = authors.map(ieee ? ieeeName : apaName);
  if (ieee && names.length > 6) return `${names[0]} et al.`;
  if (!ieee && names.length > 20) return [...names.slice(0, 19), ". . .", names.at(-1)].join(", ");
  if (names.length === 1) return names[0];
  const last = names.pop();
  const and = ieee ? terms.ieeeAnd : terms.andList;
  return `${names.join(", ")}${names.length > 1 ? "," : ieee ? "" : ","} ${and} ${last}`;
}
