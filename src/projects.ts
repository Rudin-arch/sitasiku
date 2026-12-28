import { isStyle, type Ref, type Style } from './citations.ts'

export type Project = { id: string; name: string; refIds: string[]; style?: Style; profile?: string }

export const projectStorageKey = (userId: string) => `sitasiku-projects-${userId}`

export function restoreProjects(value: unknown): Project[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is Project =>
    Boolean(item && typeof item === 'object' &&
      typeof item.id === 'string' && item.id &&
      typeof item.name === 'string' && item.name.trim() &&
      Array.isArray(item.refIds) && item.refIds.every((id: unknown) => typeof id === 'string')),
  ).map(item => ({
    id: item.id,
    name: item.name.trim(),
    refIds: [...new Set(item.refIds)],
    style: isStyle(item.style) ? item.style : 'APA 7',
    profile: item.profile === 'campus' ? 'campus' : 'general',
  }))
}

export function referencesForProject(refs: Ref[], projects: Project[], projectId: string) {
  if (!projectId) return refs
  const project = projects.find(item => item.id === projectId)
  if (!project) return []
  const ids = new Set(project.refIds)
  return refs.filter(ref => ids.has(ref.id))
}

export function setProjectReference(project: Project, refId: string, included: boolean): Project {
  const refIds = new Set(project.refIds)
  if (included) refIds.add(refId)
  else refIds.delete(refId)
  return { ...project, refIds: [...refIds] }
}

export function mergeProjects(local: Project[], remote: Project[]) {
  const merged = new Map(local.map(project => [project.id, { ...project, refIds: [...project.refIds] }]))
  for (const project of remote) {
    const current = merged.get(project.id)
    if (!current) {
      merged.set(project.id, { ...project, refIds: [...project.refIds] })
      continue
    }
    merged.set(project.id, { ...current, refIds: [...new Set([...current.refIds, ...project.refIds])], style: project.style ?? current.style, profile: project.profile ?? current.profile })
  }
  return [...merged.values()]
}
