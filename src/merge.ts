import type { Ref } from './citations'

// IEEE numbers identify a citation's position, not the source itself.
function content(ref: Ref) {
  const { number: _number, id: _id, ...source } = ref
  return JSON.stringify(Object.fromEntries(Object.entries(source).sort(([a], [b]) => a.localeCompare(b))))
}

function fingerprint(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

export type MergeResult = {
  refs: Ref[]
  added: number
  conflicts: number
  unchanged: number
}

/** Keep every local record; append remote-only sources and divergent remote versions. */
export function mergeReferences(local: Ref[], remote: Ref[]): MergeResult {
  const refs = [...local]
  const byId = new Map(refs.map(ref => [ref.id, ref]))
  const numbers = new Set(refs.map(ref => ref.number).filter((n): n is number => typeof n === 'number'))
  let nextNumber = [...numbers].reduce((max, number) => Math.max(max, number), 0)
  let added = 0
  let conflicts = 0
  let unchanged = 0

  for (const incoming of remote) {
    const existing = byId.get(incoming.id)
    const payload = content(incoming)
    if (existing && content(existing) === payload) { unchanged++; continue }
    const variantRoot = incoming.id.match(/^(.*)-drive-[a-z0-9]+(?:-\d+)?$/)?.[1]
    if (variantRoot && [...byId.entries()].some(([id, ref]) =>
      (id === variantRoot || id.startsWith(`${variantRoot}-drive-`)) &&
      content(ref) === payload
    )) { unchanged++; continue }
    if (existing && [...byId.entries()].some(([id, ref]) =>
      id.startsWith(`${incoming.id}-drive-`) && content(ref) === payload
    )) { unchanged++; continue }

    let id = incoming.id
    if (existing) {
      // Stable ID avoids duplicating the same conflict on repeated restores.
      const base = `${incoming.id}-drive-${fingerprint(payload)}`
      id = base
      let suffix = 1
      while (byId.has(id) && content(byId.get(id)!) !== payload) id = `${base}-${suffix++}`
      if (byId.has(id)) { unchanged++; continue }
      conflicts++
    } else added++

    const number = incoming.number
    const copy = { ...incoming, id, number: typeof number === 'number' && number > 0 && !numbers.has(number) ? number : ++nextNumber }
    nextNumber = Math.max(nextNumber, copy.number)
    numbers.add(copy.number)
    refs.push(copy)
    byId.set(copy.id, copy)
  }
  return { refs, added, conflicts, unchanged }
}
