import { restoreRefs, type Ref, type Style } from './citations.ts'
import { restoreProjects, type Project } from './projects.ts'

const base = 'https://www.googleapis.com/drive/v3/files'
const filename = 'sitasiku-references.json'
const projectsFilename = 'sitasiku-projects.json'
export const driveFolder = 'SitasiKu'

export type DriveBackup = {
  version: 1
  refs: Ref[]
  style: Style
  lang: 'id' | 'en'
  profile: string
  savedAt: string
}

type DriveFile = { id: string; name: string; modifiedTime?: string }
const folderMime = 'application/vnd.google-apps.folder'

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

async function findFile(token: string, name: string, parent: string, space: 'drive' | 'appDataFolder', mime?: string): Promise<DriveFile | undefined> {
  const files: DriveFile[] = []
  let pageToken: string | undefined
  do {
    const params = new URLSearchParams({
      spaces: space,
      q: `name = '${name}' and trashed = false${space === 'drive' ? ` and '${parent}' in parents` : ''}${mime ? ` and mimeType = '${mime}'` : ''}`,
      fields: 'nextPageToken,files(id,name,modifiedTime)',
      pageSize: '100',
    })
    if (pageToken) params.set('pageToken', pageToken)
    const response = await driveRequest(`${base}?${params}`, token)
    const data = await response.json() as { files?: DriveFile[]; nextPageToken?: string }
    files.push(...(data.files ?? []))
    pageToken = data.nextPageToken
  } while (pageToken)
  return files.filter(file => file.name === name)
    .sort((a, b) => (b.modifiedTime ?? '').localeCompare(a.modifiedTime ?? ''))[0]
}

async function visibleFolder(token: string) {
  return findFile(token, driveFolder, 'root', 'drive', folderMime)
}

async function visibleBackup(token: string, folderId: string, name = filename) {
  return findFile(token, name, folderId, 'drive')
}

async function legacyBackup(token: string) {
  return findFile(token, filename, 'appDataFolder', 'appDataFolder')
}

async function createFile(token: string, metadata: { name: string; mimeType: string; parents: string[] }) {
  const response = await driveRequest(`${base}?fields=id,name`, token, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(metadata),
  })
  const file = await response.json() as DriveFile
  if (!file.id) throw new Error('DRIVE_INVALID')
  return file
}

async function getFile(token: string, id: string) {
  const response = await driveRequest(`${base}/${encodeURIComponent(id)}?alt=media`, token)
  return response.json() as Promise<unknown>
}

export async function saveBackup(token: string, backup: DriveBackup) {
  const folder = await visibleFolder(token) ?? await createFile(token, {
    name: driveFolder, mimeType: folderMime, parents: ['root'],
  })
  const existing = await visibleBackup(token, folder.id)
  const content = JSON.stringify(backup)
  let id: string
  if (existing) {
    await driveRequest(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=media`, token, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content,
    })
    id = existing.id
  } else {
    const boundary = `sitasiku-${crypto.randomUUID()}`
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: filename, parents: [folder.id], mimeType: 'application/json' })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`
    const response = await driveRequest(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id`, token, {
      method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body,
    })
    const created = await response.json() as { id?: string }
    if (!created.id) throw new Error('DRIVE_INVALID')
    id = created.id
  }
  // Do not touch the old, hidden backup. Verify the visible copy before
  // reporting success; it can then be found in My Drive / SitasiKu.
  if (JSON.stringify(await getFile(token, id)) !== content) throw new Error('DRIVE_VERIFY')
}

export async function readBackup(token: string): Promise<DriveBackup | null> {
  const folder = await visibleFolder(token)
  // A previous attempt may have created the folder but failed before the file
  // was uploaded. Preserve access to the hidden backup until migration succeeds.
  const file = (folder && await visibleBackup(token, folder.id)) || await legacyBackup(token)
  if (!file) return null
  const data = await getFile(token, file.id)
  if (!data || typeof data !== 'object') throw new Error('DRIVE_INVALID')
  const backup = data as Partial<DriveBackup>
  if (backup.version !== 1 || !Array.isArray(backup.refs) ||
    !backup.refs.every(ref => ref && typeof ref === 'object' && typeof ref.id === 'string' && typeof ref.title === 'string') ||
    !['APA 7', 'IEEE'].includes(backup.style ?? '') || !['id', 'en'].includes(backup.lang ?? '') ||
    typeof backup.profile !== 'string' || typeof backup.savedAt !== 'string') throw new Error('DRIVE_INVALID')
  return { version: 1, refs: restoreRefs(backup.refs), style: backup.style!, lang: backup.lang!, profile: backup.profile, savedAt: backup.savedAt }
}

export type ProjectsBackup = { version: 1; projects: Project[]; savedAt: string }

export async function readProjectsBackup(token: string): Promise<Project[] | null> {
  const folder = await visibleFolder(token)
  if (!folder) return null
  const file = await visibleBackup(token, folder.id, projectsFilename)
  if (!file) return null
  const data = await getFile(token, file.id)
  if (!data || typeof data !== 'object') throw new Error('DRIVE_INVALID')
  const backup = data as Partial<ProjectsBackup>
  if (backup.version !== 1 || !Array.isArray(backup.projects) || typeof backup.savedAt !== 'string') throw new Error('DRIVE_INVALID')
  return restoreProjects(backup.projects)
}

export async function saveProjectsBackup(token: string, projects: Project[]) {
  const folder = await visibleFolder(token) ?? await createFile(token, {
    name: driveFolder, mimeType: folderMime, parents: ['root'],
  })
  const existing = await visibleBackup(token, folder.id, projectsFilename)
  const content = JSON.stringify({ version: 1, projects, savedAt: new Date().toISOString() } satisfies ProjectsBackup)
  let id: string
  if (existing) {
    await driveRequest(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=media`, token, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: content,
    })
    id = existing.id
  } else {
    const boundary = `sitasiku-projects-${crypto.randomUUID()}`
    const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: projectsFilename, parents: [folder.id], mimeType: 'application/json' })}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${content}\r\n--${boundary}--`
    const response = await driveRequest(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id`, token, {
      method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${boundary}` }, body,
    })
    const created = await response.json() as { id?: string }
    if (!created.id) throw new Error('DRIVE_INVALID')
    id = created.id
  }
  if (JSON.stringify(await getFile(token, id)) !== content) throw new Error('DRIVE_VERIFY')
}
