import { validateLibrary } from "./store.js";
export function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export const stamp = () => new Date().toISOString().slice(0, 10);
export function backup(library) {
  download(new Blob([JSON.stringify(library, null, 2)], { type: "application/json" }), `sitasiku-cadangan-${stamp()}.json`);
}
export async function parseBackup(file) {
  if (file.size > 2 * 1024 * 1024) throw Error("File melebihi 2 MB.");
  return validateLibrary(JSON.parse(await file.text()));
}
export function mergeLibraries(current, imported) {
  const result = structuredClone(current);
  const map = new Map(result.references.map(r => [r.id, r]));
  for (const ref of imported.references) {
    const old = map.get(ref.id);
    if (!old || ref.updatedAt > old.updatedAt) map.set(ref.id, ref);
  }
  result.references = [...map.values()];
  result.citationOrder = [...new Set([...current.citationOrder, ...imported.citationOrder, ...result.references.map(r => r.id)])];
  return result;
}
