import { restoreRefs, type Ref, type Style } from './citations'

const base = 'https://www.googleapis.com/drive/v3/files'
const filename = 'sitasiku-references.json'

export type DriveBackup = {
  version: 1
  refs: Ref[]
  style: Style
  lang: 'id' | 'en'
  profile: string
  savedAt: string
}

type DriveFile = { id: string; name: string; modifiedTime?: string }

async function driveRequest(url: string, token: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init?.headers },
  })
  if (response.status === 401) throw new Error('DRIVE_AUTH')
  if (response.status === 403) {
    const details = await response.text()
    if (/insufficient.*(permission|scope)|ACCESS_TOKEN_SCOPE_INSUFFICIENT/i.test(details)) throw new Error('DRIVE_AUTH')
  }
  if (!response.ok) throw new Error(`DRIVE_${response.status}`)
  return response
}

async function backupFile(token: string): Promise<DriveFile | undefined> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${filename}' and trashed = false`,
    fields: 'nextPageToken,files(id,name,modifiedTime)',
    pageSize: '100',
  })
  const response = await driveRequest(`${base}?${params}`, token)
  const data = await response.json() as { files?: DriveFile[] }
  return data.files?.filter(file => file.name === filename)
    .sort((a, b) => (b.modifiedTime ?? '').localeCompare(a.modifiedTime ?? ''))[0]
}

export async function saveBackup(token: string, backup: DriveBackup) {
  const existing = await backupFile(token)
  const content = JSON.stringify(backup)
  if (existing) {
    await driveRequest(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=media`, token, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content,
    })
  } else {
    const boundary = `sitasiku-${crypto.randomUUID()}`
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: filename, parents: ['appDataFolder'], mimeType: 'application/json' })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`
    await driveRequest(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`, token, {
      method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body,
    })
  }
}

export async function readBackup(token: string): Promise<DriveBackup | null> {
  const file = await backupFile(token)
  if (!file) return null
  const response = await driveRequest(`${base}/${encodeURIComponent(file.id)}?alt=media`, token)
  const data: unknown = await response.json()
  if (!data || typeof data !== 'object') throw new Error('DRIVE_INVALID')
  const backup = data as Partial<DriveBackup>
  if (backup.version !== 1 || !Array.isArray(backup.refs) ||
    !backup.refs.every(ref => ref && typeof ref === 'object' && typeof ref.id === 'string' && typeof ref.title === 'string') ||
    !['APA 7', 'IEEE'].includes(backup.style ?? '') || !['id', 'en'].includes(backup.lang ?? '') ||
    typeof backup.profile !== 'string' || typeof backup.savedAt !== 'string') throw new Error('DRIVE_INVALID')
  return { version: 1, refs: restoreRefs(backup.refs), style: backup.style!, lang: backup.lang!, profile: backup.profile, savedAt: backup.savedAt }
}
