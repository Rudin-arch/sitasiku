export const KEY = "sitasiku:library";
export function emptyLibrary() {
  return { schemaVersion: 1, revision: 0, updatedAt: new Date().toISOString(), settings: { style: "apa7", language: "id", profileId: "umum-indonesia", custom: null }, citationOrder: [], references: [] };
}
function safeCustom(p) {
  if (p == null) return null;
  const pdf = p.pdf, m = pdf?.marginsCm, terms = p.terms ?? {}, regulation = p.regulation ?? {};
  if (typeof p !== "object" || !["apa7", "ieee"].includes(p.base) || !["id", "en"].includes(p.language)
    || !["mixed", "separate"].includes(regulation.placement) || ![null, "Republik Indonesia"].includes(regulation.author)
    || !["&", "dan", undefined].includes(terms.andParenthetical) || !["dkk.", "et al.", undefined].includes(terms.etAl)
    || typeof p.listTitle !== "string" || p.listTitle.length > 100 || !["a4", "letter", "f4"].includes(pdf?.paper)
    || !["top", "left", "right", "bottom"].every(k => typeof m?.[k] === "number" && m[k] >= 1 && m[k] <= 6)
    || ![11, 12].includes(pdf.fontSize) || ![1, 1.5, 2].includes(pdf.lineSpacing) || ![0, 6, 12].includes(pdf.entryGap)
    || (pdf.pageStart !== undefined && (!Number.isInteger(pdf.pageStart) || pdf.pageStart < 0 || pdf.pageStart > 999)))
    throw Error("Profil pada cadangan tidak valid.");
  return {
    id: "custom", name: "Profil saya", base: p.base, language: p.language, kind: "general",
    terms: { andParenthetical: terms.andParenthetical ?? "&", etAl: terms.etAl ?? "dkk." },
    etAlComma: Boolean(p.etAlComma),
    regulation: { author: regulation.author, placement: regulation.placement, showGazette: regulation.showGazette !== false },
    listTitle: p.listTitle, pdf: {
      paper: pdf.paper, marginsCm: Object.fromEntries(["top", "left", "right", "bottom"].map(k => [k, m[k]])),
      fontSize: pdf.fontSize, lineSpacing: pdf.lineSpacing, entryGap: pdf.entryGap, pageStart: pdf.pageStart ?? 1
    }
  };
}
export function validateLibrary(data) {
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.references) || !Array.isArray(data.citationOrder) || !data.settings || data.references.some(r => !r.id || !["book", "journal", "website", "thesis", "regulation"].includes(r.type) || !Array.isArray(r.authors) || !r.fields || !r.date)) throw Error("Skema cadangan tidak valid.");
  const ids = data.references.map(r => r.id);
  if (new Set(ids).size !== ids.length) throw Error("ID duplikat.");
  return {
    schemaVersion: 1, revision: Number(data.revision) || 0, updatedAt: String(data.updatedAt ?? ""),
    settings: { style: ["apa7", "ieee"].includes(data.settings.style) ? data.settings.style : "apa7", language: data.settings.language === "en" ? "en" : "id", profileId: String(data.settings.profileId ?? ""), custom: safeCustom(data.settings.custom) },
    citationOrder: data.citationOrder.filter(id => ids.includes(id)),
    references: data.references.map(r => ({
      id: String(r.id), type: r.type, title: String(r.title ?? ""), noDate: Boolean(r.noDate),
      date: { year: r.date.year ?? null, month: r.date.month ?? null, day: r.date.day ?? null },
      authors: r.authors.filter(a => ["person", "single", "group"].includes(a.kind)).map(a => ({ kind: a.kind, ...(a.kind === "person" ? { given: String(a.given ?? ""), family: String(a.family ?? "") } : { name: String(a.name ?? "") }) })),
      fields: Object.fromEntries(Object.entries(r.fields).filter(([k]) => ["publisher", "city", "country", "edition", "isbn", "journal", "journalAbbrev", "volume", "issue", "pages", "doi", "url", "site", "accessDate", "changing", "degree", "university", "department", "repository", "kind", "body", "customKind", "number", "gazette"].includes(k)).map(([k, v]) => [k, k === "gazette" && v ? { name: String(v.name ?? ""), year: v.year ?? null, number: String(v.number ?? ""), supplement: String(v.supplement ?? "") } : v])),
      createdAt: String(r.createdAt ?? ""), updatedAt: String(r.updatedAt ?? ""), lastCopiedCitation: typeof r.lastCopiedCitation === "string" ? r.lastCopiedCitation : ""
    }))
  };
}
export function createStore(storage = globalThis.localStorage) {
  let current = emptyLibrary(), available = true, corrupt = false, corruptRaw = "";
  try {
    const raw = storage.getItem(KEY);
    if (raw) {
      try { current = validateLibrary(JSON.parse(raw)); }
      catch { corrupt = true; corruptRaw = raw; storage.setItem(KEY + ":corrupt", raw); }
    }
  } catch { available = false; }
  return {
    get: () => current, available: () => available, corrupt: () => corrupt, corruptRaw: () => corruptRaw,
    clearCorrupt() {
      if (!corrupt) return;
      corrupt = false;
      try { storage.removeItem(KEY); } catch { available = false; }
    },
    sync() {
      try {
        const raw = storage.getItem(KEY);
        if (raw) { const incoming = validateLibrary(JSON.parse(raw)); if (incoming.revision > current.revision) current = incoming; }
      } catch { available = false; }
      return current;
    },
    update(change) {
      if (corrupt) throw Error("Cadangan data rusak harus diunduh atau dikonfirmasi sebelum menulis ulang.");
      this.sync();
      const next = structuredClone(current);
      change(next);
      next.revision = current.revision + 1;
      next.updatedAt = new Date().toISOString();
      current = next;
      try { storage.setItem(KEY, JSON.stringify(next)); available = true; }
      catch { available = false; }
      return current;
    },
    replace(next) {
      const valid = validateLibrary(next);
      return this.update(lib => Object.assign(lib, valid));
    }
  };
}
