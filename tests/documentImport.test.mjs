import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractDois, isSupportedDocument, MAX_DOCUMENT_BYTES } from '../src/documentImport.ts'

test('accepts only PDF and image file formats under the size limit', () => {
  assert.equal(isSupportedDocument({ name: 'paper.pdf', type: 'application/pdf', size: 10 }), true)
  assert.equal(isSupportedDocument({ name: 'scan.png', type: 'image/png', size: 10 }), true)
  assert.equal(isSupportedDocument({ name: 'notes.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', size: 10 }), false)
  assert.equal(isSupportedDocument({ name: 'paper.pdf', type: 'application/pdf', size: MAX_DOCUMENT_BYTES + 1 }), false)
})

test('extracts and de-duplicates DOI values from document text', () => {
  assert.deepEqual(extractDois('DOI: 10.1234/ABC.5, again 10.1234/abc.5. And 10.5678/example-2'), [
    '10.1234/abc.5',
    '10.5678/example-2',
  ])
})
