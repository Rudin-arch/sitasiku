import { isStyle, restoreRefs, type Ref, type Style } from './citations.ts'
import { restoreProjects, type Project } from './projects.ts'
import { supabase } from './supabase.ts'

export type Workspace = { refs: Ref[]; projects: Project[]; style: Style; lang: 'id' | 'en'; profile: string }
export type CloudWorkspace = { data: Workspace; revision: number }

export const emptyWorkspace = (): Workspace => ({
  refs: [], projects: [], style: 'APA 7', lang: 'id', profile: 'general',
})

export function restoreWorkspace(value: unknown): Workspace {
  if (!value || typeof value !== 'object') return emptyWorkspace()
  const data = value as Partial<Workspace>
  return {
    refs: restoreRefs(Array.isArray(data.refs) ? data.refs.filter((item): item is Ref => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.title === 'string')) : []),
    projects: restoreProjects(data.projects),
    style: isStyle(data.style) ? data.style : 'APA 7',
    lang: data.lang === 'en' ? 'en' : 'id',
    profile: data.profile === 'campus' ? 'campus' : 'general',
  }
}

export async function readWorkspace(userId: string): Promise<CloudWorkspace> {
  if (!supabase) throw new Error('AUTH_NOT_CONFIGURED')
  const { data, error } = await supabase.from('sitasiku_workspaces').select('data,revision').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data ? { data: restoreWorkspace(data.data), revision: Number(data.revision) } : { data: emptyWorkspace(), revision: 0 }
}

export async function writeWorkspace(data: Workspace, revision: number): Promise<number> {
  if (!supabase) throw new Error('AUTH_NOT_CONFIGURED')
  const response = await supabase.rpc('sitasiku_save_workspace', { expected_revision: revision, next_data: data })
  if (response.error) throw response.error
  const next = Number(response.data)
  if (!Number.isSafeInteger(next) || next <= revision) throw new Error('INVALID_WORKSPACE_REVISION')
  return next
}
