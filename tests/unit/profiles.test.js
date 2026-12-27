import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
const ids = ["umum-indonesia", "umum-indonesia-ieee", "internasional-apa7", "internasional-ieee"];
test("empat profil bawaan valid dan tidak memuat skrip atau kunci asing", async () => {
  const keys = new Set(["id", "name", "kind", "guideline", "base", "language", "terms", "etAlComma", "regulation", "listTitle", "pdf"]);
  for (const id of ids) {
    const p = JSON.parse(await readFile(resolve(`public/js/core/profiles/${id}.json`), "utf8"));
    assert.equal(p.id, id);
    assert.deepEqual(Object.keys(p).filter(k => !keys.has(k)), []);
    assert.ok(["apa7", "ieee"].includes(p.base));
    assert.ok(["id", "en"].includes(p.language));
    assert.ok(["mixed", "separate"].includes(p.regulation.placement));
    assert.ok(p.guideline.title && p.guideline.url);
    assert.ok(Object.values(p.pdf.marginsCm).every(n => n >= 1 && n <= 6));
  }
});
