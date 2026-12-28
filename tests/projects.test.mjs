import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeProjects, projectStorageKey, referencesForProject, restoreProjects, setProjectReference } from '../src/projects.ts'

const ref = id => ({ id, title: id })

test('stores projects under account-specific browser keys', () => {
  assert.notEqual(projectStorageKey('account-a'), projectStorageKey('account-b'))
})

test('project membership filters references without mutating the main library', () => {
  const library = [ref('a'), ref('b')]
  const projects = [{ id: 'paper', name: 'Paper', refIds: ['b'] }]
  assert.deepEqual(referencesForProject(library, projects, 'paper'), [ref('b')])
  assert.deepEqual(referencesForProject(library, projects, ''), library)
  assert.deepEqual(library, [ref('a'), ref('b')])
})

test('adding or removing a project link never deletes its reference', () => {
  const project = { id: 'paper', name: 'Paper', refIds: ['a'] }
  assert.deepEqual(setProjectReference(project, 'b', true).refIds, ['a', 'b'])
  assert.deepEqual(setProjectReference(project, 'a', false).refIds, [])
  assert.deepEqual(project.refIds, ['a'])
})

test('restores only valid projects and de-duplicates reference IDs', () => {
  assert.deepEqual(restoreProjects([
    { id: 'p', name: ' Project ', refIds: ['x', 'x'] },
    { id: '', name: 'Bad', refIds: [] },
    null,
  ]), [{ id: 'p', name: 'Project', refIds: ['x'], style: 'APA 7', profile: 'general' }])
})

test('merges manual Drive sync by project ID and unions reference membership', () => {
  const local = [{ id: 'same', name: 'Paper', refIds: ['a'], style: 'APA 7', profile: 'general' }, { id: 'local', name: 'Local', refIds: [], style: 'APA 7', profile: 'general' }]
  const remote = [{ id: 'same', name: 'Paper', refIds: ['b', 'a'], style: 'IEEE', profile: 'campus' }, { id: 'remote', name: 'Remote', refIds: ['c'], style: 'APA 7', profile: 'general' }]
  assert.deepEqual(mergeProjects(local, remote), [
    { id: 'same', name: 'Paper', refIds: ['a', 'b'], style: 'IEEE', profile: 'campus' },
    { id: 'local', name: 'Local', refIds: [], style: 'APA 7', profile: 'general' },
    { id: 'remote', name: 'Remote', refIds: ['c'], style: 'APA 7', profile: 'general' },
  ])
  assert.deepEqual(local[0].refIds, ['a'])
})
