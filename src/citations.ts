export const kinds = ['book', 'journal', 'website', 'thesis', 'law'] as const
export type Kind = typeof kinds[number]
export type Style = 'APA 7' | 'IEEE'
export type Author = { name: string; organization?: boolean }
export type Ref = {
  id: string; kind: Kind; title: string; author: string; year: string; publisher: string
  journal: string; volume: string; issue: string; pages: string; url: string; doi: string
  edition: string; published: string; thesisType: string; regulationNumber: string; gazette: string
  authors?: Author[]; number?: number
}
export const blank: Ref = {
  id: '', kind: 'journal', title: '', author: '', year: '', publisher: '', journal: '',
  volume: '', issue: '', pages: '', url: '', doi: '', edition: '', published: '',
  thesisType: '', regulationNumber: '', gazette: '',
}

export function restoreRefs(items: Ref[]) {
  let next = maxNumber(items)
  // The original app prepended entries; walk the old collection oldest first.
  return [...items].reverse().map(item => ({ ...blank, ...item, number: item.number ?? ++next })).reverse()
}
export const maxNumber = (items: Ref[]) => items.reduce((max, item) => Math.max(max, item.number ?? 0), 0)
export const normalizeDoi = (value: string) => value.trim().replace(/^doi:\s*/i, '').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
export const validDoi = (value: string) => /^10\.\d{4,9}\/\S+$/i.test(normalizeDoi(value))
export const validUrl = (value: string) => {
  if (!/^https?:\/\/\S+$/i.test(value.trim())) return false
  try { return Boolean(new URL(value).hostname) } catch { return false }
}
export const getAuthors = (ref: Ref): Author[] => ref.authors ?? ref.author.split(';').map(name => ({ name: name.trim() })).filter(row => row.name)
const family = ({ name, organization }: Author) => organization ? name : name.split(',')[0].trim()
const namesOf = (ref: Ref) => getAuthors(ref).map(row => ({ ...row, name: row.name.trim() })).filter(row => row.name)
function authorLine(ref: Ref, style: Style) {
  const names = namesOf(ref).map(row => {
    if (row.organization) return row.name
    const [last, ...rest] = row.name.split(',')
    const initials = (rest.join(',').trim().match(/[\p{L}\p{N}]+/gu) ?? []).map(part => `${Array.from(part)[0]}.`).join(' ')
    if (!initials) return last.trim()
    return style === 'IEEE' ? `${initials} ${last.trim()}` : `${last.trim()}, ${initials}`
  })
  if (names.length < 2) return names[0] ?? ''
  if (style === 'APA 7' && names.length > 20) return `${names.slice(0, 19).join(', ')}, … ${names.at(-1)}`
  if (style === 'IEEE' && names.length > 6) return `${names[0]} et al.`
  const separator = style === 'APA 7' ? ', & ' : names.length > 2 ? ', and ' : ' and '
  return `${names.slice(0, -1).join(', ')}${separator}${names.at(-1)}`
}

export function apaInText(ref: Ref, narrative = false, conjunction = ' and ') {
  const names = namesOf(ref).map(family)
  const name = names.length > 2 ? `${names[0]} et al.` : names.length === 2 ? names.join(narrative ? conjunction : ' & ') : names[0] || ref.title.trim()
  const year = ref.year.trim() || ref.published.slice(0, 4) || 'n.d.'
  return narrative ? `${name} (${year})` : `(${name}, ${year})`
}

const punct = (text: string) => !text || /[.?!]$/.test(text) ? text : `${text}.`
type Part = { text: string; italic?: boolean }
export function citationParts(ref: Ref, style: Style, index: number): Part[] {
  const { kind, publisher, journal, volume, issue, edition, thesisType, regulationNumber, gazette, published } = ref
  const title = ref.title.trim()
  if (!title) return []
  const author = authorLine(ref, style)
  const year = ref.year.trim() || published.slice(0, 4)
  const pages = ref.pages.trim().replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1–')
  const doi = normalizeDoi(ref.doi)
  const url = ref.url.trim()
  const link = doi ? ` https://doi.org/${doi}` : url ? ` ${url}` : ''
  if (style === 'IEEE') {
    const longWork = kind === 'book' || kind === 'law'
    const details = kind === 'journal' ? [volume && `vol. ${volume}`, issue && `no. ${issue}`, pages && `pp. ${pages}`, year]
      : kind === 'law' ? [regulationNumber, gazette || publisher, year]
      : [kind === 'book' && edition, kind === 'thesis' && (thesisType || 'Thesis'), publisher, kind === 'website' ? published || year : year]
    const tail = details.filter(Boolean).join(', ')
    const quoted = /[?!]$/.test(title) ? `"${title}"` : `"${title.replace(/\.$/, '')},"`
    return [
      { text: `[${index}] ${author ? `${author}, ` : ''}` },
      { text: longWork ? title : quoted, italic: longWork },
      ...(kind === 'journal' && journal ? [{ text: ' ' }, { text: journal, italic: true }] : []),
      { text: `${tail ? `${longWork || (kind === 'journal' && journal) || /[?!]$/.test(title) ? ', ' : ' '}${tail}` : ''}${doi ? `, doi: ${doi}.` : url ? `. [Online]. Available: ${url}` : tail || (kind === 'journal' && journal) || longWork ? '.' : ''}` },
    ]
  }
  const monthDate = /^\d{4}-\d{2}-\d{2}$/.test(published) ? new Date(`${published}T00:00:00Z`) : null
  const date = kind === 'website' && monthDate && !Number.isNaN(+monthDate)
    ? `${monthDate.getUTCFullYear()}, ${monthDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })}` : year || 'n.d.'
  const prefix = { text: `${author ? `${punct(author)} ` : ''}(${date}). ` }
  if (kind === 'journal') {
    const venue = [journal, volume].filter(Boolean).join(', ')
    const details = `${issue ? `(${issue})` : ''}${pages ? `${venue || issue ? ', ' : ''}${pages}` : ''}`
    return [...(author ? [prefix, { text: `${punct(title)} ` }] : [{ text: `${punct(title)} (${date}). ` }]),
      { text: venue, italic: true }, { text: `${details}${venue || details ? '.' : ''}${link}` }]
  }
  if (kind === 'law') return [{ text: `${[title, regulationNumber].filter(Boolean).join(', ')} (${date}).${gazette || publisher ? ` ${punct(gazette || publisher)}` : ''}${link}` }]
  const note = kind === 'thesis' ? ` [${thesisType || 'Thesis'}]` : kind === 'book' && edition ? ` (${edition})` : ''
  const publisherText = publisher && !(kind === 'website' && namesOf(ref).length === 1 && namesOf(ref)[0].name.toLowerCase() === publisher.trim().toLowerCase()) ? ` ${punct(publisher)}` : ''
  return [...(author ? [prefix] : []), { text: title, italic: true },
    { text: `${note || !/[.?!]$/.test(title) ? `${note}.` : ''}${author ? '' : ` (${date}).`}${publisherText}${link}` }]
}
export const plainCitation = (ref: Ref, style: Style, index: number) => citationParts(ref, style, index).map(part => part.text).join('').trim()
