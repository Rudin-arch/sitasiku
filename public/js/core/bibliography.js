import id from "./locales/id.js";
import en from "./locales/en.js";
import { ordered, suffixes } from "./sort.js";
import { styles } from "./styles/registry.js";
export function bibliography(library, profile = {}) {
  const style = profile.base ?? library.settings?.style ?? "apa7";
  const terms = { ...(profile.language ?? library.settings?.language) === "en" ? en : id, ...profile.terms };
  const refs = ordered(library.references ?? [], library.citationOrder ?? [], style, profile);
  const years = style === "apa7" ? suffixes(refs) : {};
  return refs.map((ref, i) => ({
    ref, number: i + 1, yearSuffix: years[ref.id] ?? "",
    sectionStart: profile.regulation?.placement === "separate" && ref.type === "regulation" && refs[i - 1]?.type !== "regulation",
    ...styles[style].format(ref, { number: style === "ieee" ? i + 1 : null, yearSuffix: years[ref.id], terms, profile })
  }));
}
export const plain = segments => segments.map(s => s.text).join("");
