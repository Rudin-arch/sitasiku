import { blank, restoreRefs, type Ref } from './citations.ts'

const clean = (value: string) => value.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim()

export function parseRis(text: string): Ref[] {
  const refs: Ref[] = []
  let current: Ref | null = null
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9]{2})\s*-\s*(.*)$/)
    if (!match) continue
    const [, tag, raw] = match
    if (tag === 'TY') {
      current = { ...blank, kind: raw === 'BOOK' || raw === 'CHAP' ? 'book' : raw === 'THES' ? 'thesis' : raw === 'ELEC' || raw === 'WEB' ? 'website' : 'journal', authors: [] }
    } else if (tag === 'ER' && current) {
      current.id = `import-${crypto.randomUUID()}`
      current.authors = (current.authors ?? []).filter(author => author.name)
      current.author = current.authors.map(author => author.name).join('; ')
      refs.push(current)
      current = null
    } else if (current) {
      const value = clean(raw)
      if (tag === 'TI' || tag === 'T1' || tag === 'BT') current.title ||= value
      else if (tag === 'AU' || tag === 'A1') current.authors?.push({ name: value })
      else if (tag === 'PY' || tag === 'Y1') current.year ||= value.slice(0, 4)
      else if (tag === 'JO' || tag === 'JF' || tag === 'T2') current.journal ||= value
      else if (tag === 'PB') current.publisher ||= value
      else if (tag === 'VL') current.volume ||= value
      else if (tag === 'IS') current.issue ||= value
      else if (tag === 'SP') current.pages = value
      else if (tag === 'EP') current.pages = current.pages ? `${current.pages}-${value}` : value
      else if (tag === 'DO') current.doi ||= value
      else if (tag === 'UR') current.url ||= value
    }
  }
  return restoreRefs(refs)
}

export function parseBibtex(text: string): Ref[] {
  const entries = text.match(/@\w+\s*\{[\s\S]*?(?=\n@\w+\s*\{|$)/g) ?? []
  const refs: Ref[] = []
  for (const entry of entries) {
    const type = entry.match(/^@(\w+)/)?.[1]?.toLowerCase()
    const fields: Record<string, string> = {}
    const body = entry.slice(entry.indexOf('{') + 1)
    for (const match of body.matchAll(/(\w+)\s*=\s*(?:\{([^]*?)\}|"([^]*?)"|([^,\n]+))/g)) {
      fields[match[1].toLowerCase()] = clean(match[2] ?? match[3] ?? match[4] ?? '')
    }
    const title = fields.title ?? ''
    if (!title) continue
    const kind = type === 'book' || type === 'inbook' || type === 'incollection' ? 'book' : type === 'phdthesis' || type === 'mastersthesis' ? 'thesis' : type === 'misc' || type === 'online' ? 'website' : 'journal'
    const authors = (fields.author ?? fields.editor ?? '').split(/\s+and\s+/i).map(name => ({ name: clean(name) })).filter(author => author.name)
    refs.push({
      ...blank, id: `import-${crypto.randomUUID()}`, kind, title,
      author: authors.map(author => author.name).join('; '), authors,
      year: fields.year ?? '', publisher: fields.publisher ?? fields.organization ?? '',
      journal: fields.journal ?? fields.booktitle ?? '', volume: fields.volume ?? '',
      issue: fields.number ?? '', pages: fields.pages ?? '', doi: fields.doi ?? '',
      url: fields.url ?? '',
    })
  }
  return restoreRefs(refs)
}

const xmlEscape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
  }
  return (crc ^ 0xffffffff) >>> 0
}
const u16 = (value: number) => new Uint8Array([value & 255, value >>> 8 & 255])
const u32 = (value: number) => new Uint8Array([value & 255, value >>> 8 & 255, value >>> 16 & 255, value >>> 24 & 255])
const join = (...arrays: Uint8Array[]) => {
  const out = new Uint8Array(arrays.reduce((sum, item) => sum + item.length, 0))
  let offset = 0
  for (const item of arrays) { out.set(item, offset); offset += item.length }
  return out
}

/** Builds a minimal valid DOCX archive using uncompressed ZIP entries. */
export function makeDocx(paragraphs: string[]): Uint8Array {
  const encoder = new TextEncoder()
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.map(text => `<w:p><w:pPr><w:spacing w:after="160" w:line="360" w:lineRule="auto"/></w:pPr><w:r><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r></w:p>`).join('')}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr></w:body></w:document>`
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', document],
  ].map(([name, text]) => ({ name: encoder.encode(name), data: encoder.encode(text) }))
  const local: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0
  for (const file of files) {
    const crc = crc32(file.data)
    const header = join(u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(0), u32(crc), u32(file.data.length), u32(file.data.length), u16(file.name.length), u16(0), file.name)
    local.push(header, file.data)
    central.push(join(u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0), u32(crc), u32(file.data.length), u32(file.data.length), u16(file.name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset), file.name))
    offset += header.length + file.data.length
  }
  const centralBytes = join(...central)
  return join(...local, centralBytes, u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(centralBytes.length), u32(offset), u16(0))
}
