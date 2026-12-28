import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readBackup, saveBackup } from '../src/drive.ts'

const old = { version: 1, refs: [], style: 'APA 7', lang: 'id', profile: '', savedAt: '2026-01-01' }
const newer = { ...old, savedAt: '2026-12-28' }

function mockDrive({ legacy = null, folder = false, visible = null, failUpload = false } = {}) {
  const original = globalThis.fetch
  const calls = []
  let folderExists = folder
  let visibleData = visible
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(input)
    const method = init.method ?? 'GET'
    calls.push({ url, method, body: init.body })
    const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
    if (url.pathname === '/drive/v3/files' && method === 'GET') {
      const q = url.searchParams.get('q')
      if (url.searchParams.get('spaces') === 'appDataFolder') return json({ files: legacy ? [{ id: 'hidden', name: 'sitasiku-references.json' }] : [] })
      if (q.includes('mimeType')) return json({ files: folderExists ? [{ id: 'folder', name: 'SitasiKu' }] : [] })
      return json({ files: visibleData ? [{ id: 'visible', name: 'sitasiku-references.json' }] : [] })
    }
    if (url.pathname === '/drive/v3/files' && method === 'POST') {
      folderExists = true
      return json({ id: 'folder', name: 'SitasiKu' })
    }
    if (url.pathname === '/upload/drive/v3/files' && method === 'POST') {
      if (failUpload) return json({ error: 'upload failed' }, 500)
      visibleData = JSON.parse(init.body.split('\r\n\r\n')[2].split('\r\n--')[0])
      return json({ id: 'visible' })
    }
    if (url.pathname === '/upload/drive/v3/files/visible' && method === 'PATCH') {
      visibleData = JSON.parse(init.body)
      return json({})
    }
    if (url.pathname === '/drive/v3/files/visible') return json(visibleData)
    if (url.pathname === '/drive/v3/files/hidden') return json(legacy)
    throw new Error(`Unexpected Drive request ${method} ${url}`)
  }
  return { calls, restore: () => { globalThis.fetch = original } }
}

test('migrates legacy app data to a visible folder, verifies it, and leaves legacy unchanged', async () => {
  const drive = mockDrive({ legacy: old })
  try {
    assert.deepEqual(await readBackup('test'), old)
    await saveBackup('test', newer)
    assert.deepEqual(await readBackup('test'), newer)
    assert.ok(drive.calls.some(call => call.method === 'POST' && call.body?.includes('"parents":["root"]')))
    assert.ok(drive.calls.some(call => call.method === 'POST' && call.body?.includes('"parents":["folder"]')))
    assert.equal(drive.calls.filter(call => call.url.pathname.includes('/hidden') && call.method !== 'GET').length, 0)
  } finally { drive.restore() }
})

test('falls back to legacy after a failed upload, even when its visible folder exists', async () => {
  const drive = mockDrive({ legacy: old, failUpload: true })
  try {
    await assert.rejects(saveBackup('test', newer), /DRIVE_500/)
    assert.deepEqual(await readBackup('test'), old)
  } finally { drive.restore() }
})

test('updates the existing visible file without creating another file', async () => {
  const drive = mockDrive({ legacy: old, folder: true, visible: old })
  try {
    await saveBackup('test', newer)
    assert.deepEqual(await readBackup('test'), newer)
    assert.equal(drive.calls.filter(call => call.method === 'POST').length, 0)
  } finally { drive.restore() }
})
