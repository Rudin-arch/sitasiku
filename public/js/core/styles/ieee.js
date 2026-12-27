import { authorList } from "../names.js";
import { regulationName } from "../regulation.js";
import { recommended, required } from "../validate.js";
const seg = (text, italic = false) => ({ text: String(text), ...(italic ? { italic: true } : {}) });
const monthNames = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
export function format(ref, ctx = {}) {
  const terms = ctx.terms, f = ref.fields ?? {}, parts = [], missing = Object.keys(required(ref, "ieee")).concat(recommended(ref, "ieee"));
  const put = (text, italic) => { if (text) parts.push(seg(text, italic)); };
  if (ctx.number) put(`[${ctx.number}]\t`);
  if (ref.type === "regulation") {
    put(regulationName(ref) + ".", true);
    if (f.url) put(` [Online]. Available: ${f.url}`);
    return { segments: parts, missing };
  }
  const authors = authorList(ref.authors, "ieee", terms);
  function putAuthors(suffix) {
    if (!authors) return;
    if (authors.endsWith(" et al.")) {
      put(authors.slice(0, -"et al.".length));
      put("et al.", true);
    } else put(authors);
    put(suffix);
  }
  if (ref.type === "book") {
    putAuthors(", ");
    put(ref.title || "[judul]", true);
    if (f.edition) put(`, ${f.edition}${/^\d+$/.test(f.edition) ? ({ 1: "st", 2: "nd", 3: "rd" }[Number(f.edition) % 10] ?? "th") : ""} ed.`);
    put("."); // removed when edition already ended with dot by normalization below
    put(` ${f.city ? f.city + (f.country ? ", " + f.country : "") + ": " : ""}${f.publisher || "[penerbit]"}, ${ref.noDate ? terms.noDate : ref.date?.year ?? "[tahun]"}.`);
  } else if (ref.type === "journal") {
    putAuthors(", ");
    put(`"${ref.title || "[judul]"}," `);
    put(f.journalAbbrev || f.journal || "[jurnal]", true);
    if (f.volume) put(`, vol. ${f.volume}`);
    if (f.issue) put(`, no. ${f.issue}`);
    if (f.pages) put(`, ${/^\d+$/.test(f.pages) ? "p." : /^\d+[-–]\d+$/.test(f.pages) ? "pp." : "Art. no."} ${f.pages}`);
    put(`, ${ref.date?.month ? monthNames[ref.date.month - 1] + " " : ""}${ref.noDate ? terms.noDate : ref.date?.year ?? "[tahun]"}`);
    put(f.doi ? `, doi: ${f.doi}.` : ".");
    if (!f.doi && f.url) put(` [Online]. Available: ${f.url}`);
  } else if (ref.type === "website") {
    putAuthors(". ");
    put(`"${ref.title || "[judul]"}."`);
    if (f.site) put(` ${f.site}.`);
    if (f.accessDate) {
      const [year, month, day] = f.accessDate.split("-").map(Number);
      put(` Accessed: ${monthNames[month - 1] ?? "Jan."} ${day}, ${year}.`);
    }
    put(` [Online]. Available: ${f.url || "[URL]"}`);
  } else if (ref.type === "thesis") {
    putAuthors(", ");
    put(`"${ref.title || "[judul]"}," ${terms.ieeeThesis?.[f.degree] ?? terms.thesis[f.degree] ?? terms.thesis.tesis}`);
    for (const field of ["department", "university", "city", "country"]) if (f[field]) put(`, ${f[field]}`);
    put(`, ${ref.noDate ? terms.noDate : ref.date?.year ?? "[tahun]"}.`);
    if (f.url) put(` [Online]. Available: ${f.url}`);
  }
  // Trim doubled full stops created by abbreviated edition.
  for (let i = 0; i < parts.length - 1; i++) if (parts[i].text.endsWith(".") && parts[i + 1].text === ".") parts.splice(i + 1, 1);
  return { segments: parts, missing };
}
export const ieee = { id: "ieee", label: "IEEE", ordering: "citation", numbering: "[n]", yearSuffix: false, citation: "number", format };
