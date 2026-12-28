export const kinds = ['book', 'journal', 'website', 'thesis', 'law'] as const
export type Kind = typeof kinds[number]
export const styles = ['APA 7', 'IEEE', 'Harvard', 'Chicago (Author-Date)', 'Vancouver', 'AMA', 'MLA 9', 'OSCOLA', 'Bluebook', 'ACS'] as const
export type Style = typeof styles[number]
export const isStyle = (value: unknown): value is Style => styles.some(style => style === value)
export const isNumericStyle = (style: Style) => ['IEEE', 'Vancouver', 'AMA', 'ACS', 'OSCOLA', 'Bluebook'].includes(style)
export type Author = { name: string; organization?: boolean }
export type Ref = {
  id: string; kind: Kind; title: string; author: string; year: string; publisher: string
  journal: string; journalAbbrev: string; volume: string; issue: string; pages: string; url: string; doi: string
  edition: string; published: string; thesisType: string; regulationNumber: string; gazette: string
  jurisdiction: string; court: string; caseNumber: string; reporter: string
  authors?: Author[]; number?: number
}
export const blank: Ref = {
  id: '', kind: 'journal', title: '', author: '', year: '', publisher: '', journal: '', journalAbbrev: '',
  volume: '', issue: '', pages: '', url: '', doi: '', edition: '', published: '',
  thesisType: '', regulationNumber: '', gazette: '', jurisdiction: '', court: '', caseNumber: '', reporter: '',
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
const words = (...values: (string | undefined | false)[]) => values.filter(Boolean).join(' ')
const appendLink = (ref: Ref) => {
  const doi = normalizeDoi(ref.doi)
  return doi ? ` https://doi.org/${doi}` : ref.url.trim() ? ` ${ref.url.trim()}` : ''
}
const personName = ({ name, organization }: Author, full = false, inverted = true) => {
  if (organization) return name.trim()
  const [last, ...rest] = name.split(',')
  const given = rest.join(',').trim()
  if (!given) return last.trim()
  const first = full ? given : (given.match(/[\p{L}\p{N}]+/gu) ?? []).map(part => `${Array.from(part)[0]}.`).join(' ')
  return inverted ? `${last.trim()}, ${first}` : `${first} ${last.trim()}`
}
const alternateAuthors = (ref: Ref, style: Style) => {
  const people = namesOf(ref)
  const full = style === 'Chicago (Author-Date)' || style === 'MLA 9' || style === 'OSCOLA' || style === 'Bluebook'
  const inverted = !['Vancouver', 'AMA', 'Bluebook'].includes(style)
  const limit = style === 'AMA' && people.length > 6 ? 3 : style === 'Vancouver' && people.length > 6 ? 6 : people.length
  const names = people.slice(0, limit).map((person, index) => {
    if ((style === 'Vancouver' || style === 'AMA') && !person.organization) {
      const [last, ...given] = person.name.split(',')
      const initials = (given.join(',').match(/[\p{L}\p{N}]+/gu) ?? []).map(part => Array.from(part)[0]).join('')
      return `${last.trim()}${initials ? ` ${initials}` : ''}`
    }
    return personName(person, full, inverted || (style === 'MLA 9' && index === 0))
  })
  if (people.length > limit) return `${names.join(style === 'ACS' ? '; ' : ', ')}, et al.`
  if (style === 'ACS') return names.join('; ')
  if (style === 'Vancouver' || style === 'AMA' || style === 'OSCOLA' || style === 'Bluebook') return names.join(', ')
  return names.length > 1 ? `${names.slice(0, -1).join(', ')}${names.length > 2 ? ', and ' : ' and '}${names.at(-1)}` : names[0] ?? ''
}
export function shortCitation(ref: Ref, style: Style, index: number, narrative = false, page = '') {
  const names = namesOf(ref).map(family)
  const who = names.length > 2 ? `${names[0]} et al.` : names.length === 2 ? names.join(style === 'MLA 9' ? ' and ' : ' & ') : names[0] || ref.title.trim()
  const year = ref.year.trim() || ref.published.slice(0, 4) || 'n.d.'
  const pinpoint = page.trim()
  if (style === 'IEEE') return `[${index}]${pinpoint ? `, p. ${pinpoint}` : ''}`
  if (style === 'Vancouver') return `(${index})${pinpoint ? `, p. ${pinpoint}` : ''}`
  if (style === 'AMA') return `${index}${pinpoint ? `(p${pinpoint})` : ''}`
  if (style === 'ACS') return `(${index})${pinpoint ? `, p. ${pinpoint}` : ''}`
  if (style === 'OSCOLA' || style === 'Bluebook') return `${index}. ${plainCitation(ref, style, index)}${pinpoint ? ` ${pinpoint}` : ''}`
  if (style === 'MLA 9') return narrative ? `${who}${pinpoint ? ` ${pinpoint}` : ''}` : `(${who}${pinpoint ? ` ${pinpoint}` : ''})`
  if (style === 'Harvard') return narrative ? `${who} (${year})` : `(${who} ${year}${pinpoint ? `, p. ${pinpoint}` : ''})`
  if (style === 'Chicago (Author-Date)') return narrative ? `${who} (${year})` : `(${who} ${year}${pinpoint ? `, ${pinpoint}` : ''})`
  return narrative ? apaInText(ref, true) : `(${who}, ${year}${pinpoint ? `, p. ${pinpoint}` : ''})`
}
function alternateParts(ref: Ref, style: Style, index: number): Part[] {
  const { kind, publisher, journal, volume, issue, edition, thesisType, regulationNumber, gazette, published } = ref
  const title = ref.title.trim()
  const author = alternateAuthors(ref, style)
  const year = ref.year.trim() || published.slice(0, 4) || 'n.d.'
  const pages = ref.pages.trim().replace(/(\d)\s*[-–]\s*(?=\d)/g, '$1–')
  const link = appendLink(ref)
  const isJournal = kind === 'journal'
  const isLaw = kind === 'law'
  const caseWork = isLaw && Boolean(ref.court || ref.reporter || ref.caseNumber)
  const venue = (style === 'Vancouver' || style === 'AMA' || style === 'ACS') && ref.journalAbbrev?.trim() || journal
  const journalPart = venue ? [{ text: venue, italic: true }] : []
  const quote = `"${title.replace(/\.$/, '')}."`
  if (isLaw && (style === 'OSCOLA' || style === 'Bluebook')) {
    const jurisdiction = ref.jurisdiction?.trim()
    const court = ref.court?.trim()
    const reporter = ref.reporter?.trim()
    const caseNumber = ref.caseNumber?.trim()
    const lawDetail = caseWork
      ? style === 'OSCOLA'
        ? words(`[${year}]`, reporter, caseNumber && `(${caseNumber})`, court && `(${court})`, jurisdiction && `[${jurisdiction}]`)
        : words(reporter, caseNumber, `(${words(court, year)})`, jurisdiction && `[${jurisdiction}]`)
      : words(regulationNumber, year, gazette || publisher, jurisdiction && `(${jurisdiction})`)
    return [{ text: title, italic: caseWork }, { text: `${lawDetail ? ` ${lawDetail}` : ''}.${link}` }]
  }
  if (style === 'Harvard') {
    const start = author ? `${author} (${year}) ` : ''
    if (isJournal) return [{ text: `${start}'${title}'${author ? '' : ` (${year})`}, ` }, ...journalPart, { text: `${venue ? ', ' : ''}${[volume && `${volume}${issue ? `(${issue})` : ''}`, pages && `pp. ${pages}`].filter(Boolean).join(', ')}.${link}` }]
    const tail = [kind === 'thesis' && thesisType, publisher || gazette, isLaw && regulationNumber].filter(Boolean).join('. ')
    return [{ text: start }, { text: title, italic: !isLaw }, { text: `${author ? '' : ` (${year})`}${kind === 'book' && edition ? ` (${edition})` : ''}.${tail ? ` ${punct(tail)}` : ''}${link}` }]
  }
  if (style === 'Chicago (Author-Date)') {
    const start = author ? `${punct(author)} ${year}. ` : ''
    if (isJournal) return [{ text: `${start}${quote}${author ? '' : ` ${year}.`} ` }, ...journalPart, { text: `${venue ? ' ' : ''}${volume}${issue ? `, no. ${issue}` : ''}${pages ? `: ${pages}` : ''}.${link}` }]
    const tail = [kind === 'thesis' && thesisType, publisher || gazette, isLaw && regulationNumber].filter(Boolean).join('. ')
    return [{ text: start }, { text: title, italic: !isLaw }, { text: `${edition ? `, ${edition}` : ''}.${author ? '' : ` ${year}.`}${tail ? ` ${punct(tail)}` : ''}${link}` }]
  }
  if (style === 'Vancouver' || style === 'AMA') {
    const start = style === 'Vancouver' ? `${index}. ` : `${index}. `
    if (isJournal) return [{ text: `${start}${author ? `${punct(author)} ` : ''}${punct(title)} ` }, ...journalPart, { text: `${venue ? '. ' : ''}${year}${volume ? `;${volume}` : ''}${issue ? `(${issue})` : ''}${pages ? `:${pages}` : ''}.${link}` }]
    return [{ text: `${start}${author ? `${punct(author)} ` : ''}` }, { text: title, italic: kind === 'book' }, { text: `${edition ? `; ${edition}` : ''}. ${[kind === 'thesis' && thesisType, publisher || gazette, year, isLaw && regulationNumber].filter(Boolean).join('; ')}.${link}` }]
  }
  if (style === 'MLA 9') {
    const start = author ? `${punct(author)} ` : ''
    if (isJournal) return [{ text: `${start}${quote} ` }, ...journalPart, { text: `${venue ? ', ' : ''}${[volume && `vol. ${volume}`, issue && `no. ${issue}`, year, pages && `pp. ${pages}`].filter(Boolean).join(', ')}.${link}` }]
    const tail = [edition, publisher || gazette, year, isLaw && regulationNumber].filter(Boolean).join(', ')
    return [{ text: start }, { text: title, italic: !isLaw }, { text: `.${tail ? ` ${tail}.` : ''}${link}` }]
  }
  if (style === 'ACS') {
    const start = `(${index}) ${author ? `${author} ` : ''}`
    if (isJournal) return [{ text: `${start}${punct(title)} ` }, ...journalPart, { text: `${venue ? ' ' : ''}${year}${volume ? `, ${volume}` : ''}${issue ? ` (${issue})` : ''}${pages ? `, ${pages}` : ''}.${link}` }]
    return [{ text: start }, { text: title, italic: kind === 'book' }, { text: `. ${[publisher || gazette, year, isLaw && regulationNumber].filter(Boolean).join(', ')}.${link}` }]
  }
  // OSCOLA and Bluebook non-legal works are commonly cited in footnotes.
  if (isJournal) return [{ text: `${author ? `${author}, ` : ''}'${title}' (${year}) ` }, ...journalPart, { text: `${volume ? ` ${volume}` : ''}${issue ? `(${issue})` : ''}${pages ? ` ${pages}` : ''}.${link}` }]
  return [{ text: author ? `${author}, ` : '' }, { text: title, italic: true }, { text: ` (${[publisher, year].filter(Boolean).join(' ')})${edition ? ` ${edition}` : ''}.${link}` }]
}
export function citationParts(ref: Ref, style: Style, index: number): Part[] {
  const { kind, publisher, journal, volume, issue, edition, thesisType, regulationNumber, gazette, published } = ref
  const title = ref.title.trim()
  if (!title) return []
  if (style !== 'APA 7' && style !== 'IEEE') return alternateParts(ref, style, index)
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
