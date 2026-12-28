import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyWorkspace, restoreWorkspace } from '../src/workspace.ts'

test('new accounts start with an empty cloud workspace, not sample references', () => {
  assert.deepEqual(emptyWorkspace(), { refs: [], projects: [], style: 'APA 7', lang: 'id', profile: 'general' })
  assert.deepEqual(restoreWorkspace(null), emptyWorkspace())
})

test('cloud workspace restores project settings and sanitizes preferences', () => {
  const restored = restoreWorkspace({
    refs: [], projects: [{ id: 'p', name: ' Thesis ', refIds: ['r', 'r'], style: 'IEEE', profile: 'campus' }],
    style: 'invalid', lang: 'invalid', profile: '<script>',
  })
  assert.deepEqual(restored.projects, [{ id: 'p', name: 'Thesis', refIds: ['r'], style: 'IEEE', profile: 'campus' }])
  assert.equal(restored.style, 'APA 7')
  assert.equal(restored.lang, 'id')
  assert.equal(restored.profile, 'general')
})
