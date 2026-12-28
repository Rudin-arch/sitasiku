import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeReferences } from '../src/merge.ts'

const ref = (id, title, number) => ({ id, kind: 'book', title, author: 'A', year: '2026', publisher: '', journal: '', volume: '', issue: '', pages: '', url: '', doi: '', edition: '', published: '', thesisType: '', regulationNumber: '', gazette: '', number })

test('unions separate devices without replacing local entries or IEEE numbers', () => {
  const local = [ref('a', 'Local', 1)]
  const result = mergeReferences(local, [ref('b', 'Remote', 1)])
  assert.equal(result.added, 1)
  assert.deepEqual(result.refs.map(x => x.number), [1, 2])
  assert.deepEqual(local, [ref('a', 'Local', 1)])
})

test('preserves both edits to one ID and does not duplicate a conflict twice', () => {
  const local = [ref('a', 'Locally edited', 1)]
  const remote = [ref('a', 'Drive edit', 1)]
  const first = mergeReferences(local, remote)
  assert.equal(first.conflicts, 1)
  assert.equal(first.refs.length, 2)
  assert.equal(first.refs[1].title, 'Drive edit')
  assert.notEqual(first.refs[1].id, 'a')
  assert.equal(first.refs[1].number, 2)
  const second = mergeReferences(first.refs, remote)
  assert.equal(second.conflicts, 0)
  assert.equal(second.refs.length, 2)
})

test('ignores IEEE-only differences and preserves unchanged records', () => {
  const result = mergeReferences([ref('a', 'Same', 3)], [ref('a', 'Same', 10)])
  assert.equal(result.unchanged, 1)
  assert.deepEqual(result.refs.map(x => x.number), [3])
})

test('does not create a second copy of a variant already present as the original', () => {
  const deviceA = [ref('a', 'Device A edit', 1)]
  const deviceB = [ref('a', 'Device B edit', 1)]
  const cloud = mergeReferences(deviceA, deviceB).refs
  const result = mergeReferences(deviceB, cloud)
  assert.equal(result.refs.length, 2)
  assert.deepEqual(result.refs.map(x => x.title).sort(), ['Device A edit', 'Device B edit'])
})
