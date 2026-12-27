import { plain } from "../core/bibliography.js";
function escape(text) {
  return String(text).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
export function htmlEntries(entries) {
  return entries.map(entry => `${entry.sectionStart ? "<p><b>Peraturan Perundang-undangan</b></p>" : ""}<p style="margin:0 0 0 36pt;text-indent:-36pt">${entry.segments.map(s => s.italic ? `<i>${escape(s.text)}</i>` : escape(s.text)).join("")}</p>`).join("");
}
export async function copyEntries(entries, fallback) {
  const text = entries.map(e => `${e.sectionStart ? "Peraturan Perundang-undangan\n" : ""}${plain(e.segments)}`).join("\n"), html = htmlEntries(entries);
  try {
    if (navigator.clipboard?.write && globalThis.ClipboardItem) {
      await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([text], { type: "text/plain" }) })]);
      return true;
    }
  } catch { /* fallback */ }
  const selection = getSelection(), range = document.createRange();
  fallback.replaceChildren();
  fallback.hidden = false;
  for (const entry of entries) {
    if (entry.sectionStart) {
      const heading = document.createElement("h3");
      heading.textContent = "Peraturan Perundang-undangan";
      fallback.append(heading);
    }
    const p = document.createElement("p");
    for (const s of entry.segments) {
      const element = s.italic ? document.createElement("i") : document.createElement("span");
      element.textContent = s.text; p.append(element);
    }
    fallback.append(p);
  }
  range.selectNodeContents(fallback); selection.removeAllRanges(); selection.addRange(range);
  if (document.execCommand("copy")) { selection.removeAllRanges(); fallback.replaceChildren(); fallback.hidden = true; return true; }
  return false;
}
