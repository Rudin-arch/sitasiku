import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDocx, parseBibtex, parseRis } from '../src/referenceFiles.ts'

test('imports basic RIS fields and creates a stable reference shape', () => {
  const [ref] = parseRis('TY  - JOUR\nTI  - Example paper\nAU  - Doe, Jane\nPY  - 2024\nJO  - Journal Example\nDO  - 10.1000/example\nER  -')
  assert.equal(ref.title, 'Example paper')
  assert.equal(ref.author, 'Doe, Jane')
  assert.equal(ref.year, '2024')
  assert.equal(ref.journal, 'Journal Example')
  assert.equal(ref.doi, '10.1000/example')
})

test('imports BibTeX fields and skips entries without titles', () => {
  const refs = parseBibtex('@article{a, title={A Paper}, author={Doe, Jane and Smith, John}, year={2023}, journal={Example}, volume={2}, pages={4--9}, doi={10.1/a}}\n@book{b, author={Unknown}}')
  assert.equal(refs.length, 1)
  assert.equal(refs[0].title, 'A Paper')
  assert.equal(refs[0].authors?.length, 2)
  assert.equal(refs[0].journal, 'Example')
})

test('creates a valid ZIP-based Word document with document XML', () => {
  const bytes = makeDocx(['References', 'A & B < C'])
  const content = new TextDecoder().decode(bytes)
  assert.equal(new DataView(bytes.buffer).getUint32(bytes.length - 22, true), 0x06054b50)
  assert.match(content, /word\/document\.xml/)
  assert.match(content, /A &amp; B &lt; C/)
})
