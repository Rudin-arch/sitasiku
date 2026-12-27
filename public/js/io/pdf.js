import { plain } from "../core/bibliography.js";
import { stamp } from "./backup.js";
let loading;
async function getPDF() {
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/vendor/jspdf.umd.min.js";
    script.onload = () => resolve(window.jspdf.jsPDF);
    script.onerror = () => reject(Error("Pustaka PDF belum bisa dimuat."));
    document.head.append(script);
  });
  return loading;
}
async function fontBase64(name) {
  const response = await fetch(`/vendor/SitasiKuSerif-${name}.ttf`);
  if (!response.ok) throw Error("Huruf PDF belum bisa dimuat.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export async function makePDF(entries, profile) {
  if (!entries.length) throw Error("Belum ada referensi.");
  const glyphsResponse = await fetch("/vendor/supported-codepoints.json");
  if (!glyphsResponse.ok) throw Error("Daftar aksara PDF tidak tersedia.");
  const supported = new Set(await glyphsResponse.json());
  const hasGlyphs = value => [...value].every(char => supported.has(char.codePointAt(0)) || char === "\t" || char === "\n");
  for (const entry of entries) if (!hasGlyphs(plain(entry.segments))) throw Error(`Beberapa huruf di "${entry.ref.title}" tidak didukung oleh PDF ini.`);
  if (!hasGlyphs(profile.listTitle ?? "")) throw Error("Judul PDF memakai aksara yang tidak didukung.");
  const [PDF, regular, italic, bold] = await Promise.all([getPDF(), fontBase64("Regular"), fontBase64("Italic"), fontBase64("Bold")]);
  const cfg = profile.pdf, size = { a4: [210, 297], letter: [215.9, 279.4], f4: [215, 330] }[cfg.paper] ?? [210, 297];
  const pdf = new PDF({ unit: "mm", format: size, compress: true });
  for (const [name, data] of [["normal", regular], ["italic", italic], ["bold", bold]]) {
    const file = `${name}.ttf`; pdf.addFileToVFS(file, data); pdf.addFont(file, "SitasiKuSerif", name);
  }
  pdf.setProperties({ title: profile.listTitle ?? "Daftar Pustaka", creator: "SitasiKu", subject: profile.language === "en" ? "References" : "Daftar pustaka" });
  const margin = cfg.marginsCm, left = margin.left * 10, right = size[0] - margin.right * 10, bottom = size[1] - margin.bottom * 10;
  const fontSize = cfg.fontSize ?? 12, lineHeight = fontSize * .352778 * 1.2 * (cfg.lineSpacing ?? 1);
  const indent = 12.7, numbered = profile.base === "ieee";
  pdf.setFont("SitasiKuSerif", "normal"); pdf.setFontSize(fontSize);
  let y = margin.top * 10, page = 0;
  function footer() {
    const start = cfg.pageStart ?? 1;
    if (start > 0) {
      pdf.setFont("SitasiKuSerif", "normal"); pdf.setFontSize(10);
      pdf.text(String(start + page), size[0] / 2, size[1] - margin.bottom * 5, { align: "center" });
      pdf.setFontSize(fontSize);
    }
  }
  function next() { footer(); pdf.addPage(size); page++; y = margin.top * 10; }
  if (profile.listTitle) {
    pdf.setFont("SitasiKuSerif", "bold");
    pdf.text(profile.listTitle, size[0] / 2, y + lineHeight, { align: "center" });
    y += lineHeight * 3;
  }
  // Line layout uses the same segments as preview. Preserve each character's font style.
  for (const entry of entries) {
    if (entry.sectionStart) {
      if (y + lineHeight * 3 > bottom) next();
      pdf.setFont("SitasiKuSerif", "bold");
      pdf.text("Peraturan Perundang-undangan", left, y + lineHeight);
      y += lineHeight * 2;
    }
    const chars = [];
    for (const segment of entry.segments) for (const char of segment.text) chars.push({ char, italic: !!segment.italic });
    if (numbered && chars[0]?.char === "[") {
      const cut = chars.findIndex(c => c.char === "\t");
      if (cut >= 0) {
        chars.splice(0, cut + 1);
        entry._pdfNumber = `[${entry.number}]`;
      }
    }
    const lines = [], firstX = left + (numbered ? indent : 0), continuationX = left + indent;
    let current = [], width = 0, lineIndex = 0;
    const pushLine = () => { lines.push(current); current = []; width = 0; lineIndex++; };
    for (let i = 0; i < chars.length; i++) {
      const item = chars[i], x = lineIndex ? continuationX : firstX, max = right - x;
      pdf.setFont("SitasiKuSerif", item.italic ? "italic" : "normal");
      const cw = pdf.getTextWidth(item.char === "\t" ? " " : item.char);
      if (width + cw > max && current.length) {
        let split = -1;
        for (let j = current.length - 1; j >= 0; j--) if (/[\s/?&=.\-]/.test(current[j].char)) { split = j + 1; break; }
        if (split > 0 && split < current.length) {
          const rest = current.splice(split);
          pushLine(); current = rest.filter(c => c.char !== " ");
          width = current.reduce((sum, c) => { pdf.setFont("SitasiKuSerif", c.italic ? "italic" : "normal"); return sum + pdf.getTextWidth(c.char); }, 0);
        } else pushLine();
      }
      if (item.char !== "\t") { current.push(item); width += cw; }
    }
    if (current.length) pushLine();
    if (y + Math.min(2, lines.length) * lineHeight > bottom) next();
    for (let i = 0; i < lines.length; i++) {
      if (y + lineHeight > bottom) next();
      let x = i ? continuationX : firstX;
      if (numbered && i === 0) { pdf.setFont("SitasiKuSerif", "normal"); pdf.text(entry._pdfNumber ?? `[${entry.number}]`, left, y + lineHeight); }
      let run = "", style = null;
      const flush = () => { if (!run) return; pdf.setFont("SitasiKuSerif", style ? "italic" : "normal"); pdf.text(run, x, y + lineHeight); x += pdf.getTextWidth(run); run = ""; };
      for (const item of lines[i]) { if (style !== item.italic) { flush(); style = item.italic; } run += item.char; }
      flush(); y += lineHeight;
    }
    y += (cfg.entryGap ?? 6) * .352778;
  }
  footer();
  pdf.save(`sitasiku-daftar-pustaka-${stamp()}.pdf`);
}
