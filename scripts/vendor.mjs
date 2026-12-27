import { copyFile, readFile } from "node:fs/promises";
import { resolve } from "node:path";
const source = resolve("node_modules/jspdf/dist/jspdf.umd.min.js");
const target = resolve("public/vendor/jspdf.umd.min.js");
if (process.argv.includes("--check")) {
  const [a, b] = await Promise.all([readFile(source), readFile(target)]);
  if (!a.equals(b)) throw Error("Vendor jsPDF tidak sesuai node_modules. Jalankan npm run vendor.");
} else await copyFile(source, target);
