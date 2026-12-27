import id from "./locales/id.js";
import en from "./locales/en.js";
import { authorLabel } from "./names.js";
import { shortRegulation } from "./regulation.js";
export function citation(entry, profile = {}, kind = "parenthetical", locator = "") {
  const { ref, number, yearSuffix } = entry;
  const terms = { ...(profile.language === "en" ? en : id), ...profile.terms };
  if (profile.base === "ieee") return `[${number}${locator ? `, ${ref.type === "regulation" ? "Pasal" : terms.page} ${locator}` : ""}]`;
  if (ref.type === "regulation") {
    const name = shortRegulation(ref);
    return kind === "narrative" ? `${locator ? `Pasal ${locator} ` : ""}${name}` : `(${name}${locator ? `, Pasal ${locator}` : ""})`;
  }
  const authors = ref.authors ?? [];
  let name = authors.length > 2 ? `${authorLabel(authors[0])}${profile.etAlComma ? "," : ""} ${terms.etAl}` : authors.map(authorLabel).join(kind === "narrative" ? ` ${terms.andNarrative} ` : ` ${terms.andParenthetical} `);
  if (!name) name = ref.title || "[judul]";
  const date = ref.noDate || !ref.date?.year ? terms.noDate + (yearSuffix ? "-" + yearSuffix : "") : `${ref.date.year}${yearSuffix ?? ""}`;
  const place = locator ? `, ${terms.page} ${locator}` : "";
  return kind === "narrative" ? `${name} (${date}${place})` : `(${name}, ${date}${place})`;
}
