import { doi, clean } from "./normalize.js";
const strip = text => clean(String(text ?? "").replace(/<[^>]*>/g, ""));
export function mapCrossref(message, inputDoi) {
  const map = { "journal-article": "journal", book: "book", monograph: "book", "edited-book": "book", "reference-book": "book", dissertation: "thesis" };
  const type = map[message.type];
  if (!type) throw new Error(`Jenis "${message.type}" belum didukung.`);
  const date = (message["published-print"]?.["date-parts"] ?? message.issued?.["date-parts"] ?? [])[0] ?? [];
  const title = [message.title?.[0], message.subtitle?.[0]].filter(Boolean).map(strip).join(": ");
  return {
    type, title, noDate: !date[0], date: { year: date[0] ?? null, month: date[1] ?? null, day: date[2] ?? null },
    authors: (message.author ?? []).map(a => a.given && a.family ? { kind: "person", given: strip(a.given), family: strip(a.family) } : a.family ? { kind: "single", name: strip(a.family) } : { kind: "group", name: strip(a.name) }).filter(a => a.family || a.name),
    fields: {
      doi: doi(inputDoi), journal: strip(message["container-title"]?.[0]), journalAbbrev: strip(message["short-container-title"]?.[0]),
      volume: clean(message.volume), issue: clean(message.issue), pages: clean(message.page ?? message["article-number"]), publisher: type === "book" ? strip(message.publisher) : "",
      degree: type === "thesis" ? "tesis" : ""
    }
  };
}
