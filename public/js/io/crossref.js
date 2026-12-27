import { doi } from "../core/normalize.js";
import { mapCrossref } from "../core/crossref-map.js";
export async function lookup(value, signal) {
  const identifier = doi(value);
  if (!identifier) throw Error("DOI tidak valid. Contoh: 10.1234/artikel.");
  const timeout = AbortSignal.timeout(8000);
  const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(identifier)}`, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  if (response.status === 404) throw Error("Data DOI ini tidak ada di Crossref. Isi manual, DOI tetap disimpan.");
  if (response.status === 429) throw Error("Crossref membatasi pencarian. Coba lagi nanti atau isi manual.");
  if (!response.ok) throw Error("Pencarian gagal. Periksa internet atau isi manual.");
  return mapCrossref((await response.json()).message, identifier);
}
