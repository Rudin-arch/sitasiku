export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024
const doiPattern = /\b10\.\d{4,9}\/[-._;()/:A-Z0-9]+/gi

export function isSupportedDocument(file: Pick<File, 'name' | 'type' | 'size'>) {
  const ext = file.name.toLowerCase().split('.').pop()
  const isPdf = file.type === 'application/pdf' || (!file.type && ext === 'pdf')
  const isImage = file.type.startsWith('image/') || (!file.type && ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'tif', 'tiff'].includes(ext ?? ''))
  return (isPdf || isImage) && file.size > 0 && file.size <= MAX_DOCUMENT_BYTES
}

export function extractDois(text: string) {
  const matches = text.match(doiPattern) ?? []
  return [...new Set(matches.map(value => value.replace(/[.,;:)\]}]+$/g, '').toLowerCase()))].slice(0, 30)
}

async function pdfText(file: File) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer(), useSystemFonts: true }).promise
  const pages: string[] = []
  const limit = Math.min(pdf.numPages, 80)
  for (let pageNumber = 1; pageNumber <= limit; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    pages.push(content.items.map(item => 'str' in item ? item.str : '').join(' '))
  }
  return pages.join('\n')
}

async function imageText(file: File, progress: (value: number) => void) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng+ind', undefined, { logger: event => {
    if (event.status === 'recognizing text') progress(Math.round(event.progress * 100))
  } })
  try {
    const result = await worker.recognize(file)
    return result.data.text
  } finally {
    await worker.terminate()
  }
}

export async function extractDocumentText(file: File, progress: (value: number) => void = () => {}) {
  if (!isSupportedDocument(file)) throw new Error('UNSUPPORTED_DOCUMENT')
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) return pdfText(file)
  return imageText(file, progress)
}
