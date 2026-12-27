/** @typedef {{text: string, italic?: boolean}} Segment */
/** @typedef {{kind: "person", given: string, family: string} | {kind: "single" | "group", name: string}} Author */
/** @typedef {"book" | "journal" | "website" | "thesis" | "regulation"} SourceType */
/** @typedef {{id: string, type: SourceType, authors: Author[], title: string, noDate: boolean, date: {year: number | null, month?: number | null, day?: number | null}, fields: Record<string, any>, createdAt?: string, updatedAt?: string}} Reference */
/** @typedef {{schemaVersion: number, revision: number, updatedAt: string, settings: {style: string, language: string, profileId: string | null, custom?: object | null}, citationOrder: string[], references: Reference[]}} Library */
/** @typedef {{base: "apa7" | "ieee", language: "id" | "en", terms?: object, regulation?: object, listTitle?: string, pdf?: object}} Profile */
export {};
