import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { blank, citationParts, getAuthors, isNumericStyle, kinds, maxNumber, normalizeDoi, plainCitation, restoreRefs, shortCitation, styles, validDoi, validUrl, type Author, type Kind, type Ref, type Style } from './citations'
import { supabase } from './supabase'
import { driveFolder, readBackup, readProjectsBackup, saveBackup, saveProjectsBackup } from './drive'
import { mergeReferences, type MergeResult } from './merge'
import { extractDocumentText, extractDois, isSupportedDocument, MAX_DOCUMENT_BYTES } from './documentImport'
import { mergeProjects, projectStorageKey, referencesForProject, restoreProjects, setProjectReference, type Project } from './projects'
import { makeDocx, parseBibtex, parseRis } from './referenceFiles'
import { emptyWorkspace, readWorkspace, restoreWorkspace, writeWorkspace, type CloudWorkspace, type Workspace } from './workspace'

const paths = {
  logo: 'M12 7v14M3 18V4h4a5 5 0 0 1 5 5 5 5 0 0 1 5-5h4v14h-5a4 4 0 0 0-4 3 4 4 0 0 0-4-3z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  library: 'M4 5v14M9 5v14M14 5v14M18 6l3 12',
  search: 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  quote: 'M3 13h7v7H3zM14 13h7v7h-7zM3 13a7 7 0 0 1 7-7M14 13a7 7 0 0 1 7-7',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM10 2h4l1 3 3 1 3-1 2 4-2 2v2l2 2-2 4-3-1-3 1-1 3h-4l-1-3-3-1-3 1-2-4 2-2v-2L1 9l2-4 3 1 3-1z',
  plus: 'M12 5v14M5 12h14', arrow: 'M5 12h14m-6-6 6 6-6 6', external: 'M13 5h6v6m0-6-9 9M19 13v6H5V5h6',
  down: 'm6 9 6 6 6-6', left: 'm15 18-6-6 6-6', right: 'm9 18 6-6-6-6',
  book: 'M5 3h14v18H7a2 2 0 0 1 0-4h12M5 19V5a2 2 0 0 1 2-2M9 7h6M9 11h6',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
  folder: 'M3 6h7l2 2h9v11H3z',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20m-10-10a17 17 0 0 1 0 20 17 17 0 0 1 0-20Z',
  cap: 'm2 10 10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5m4-2v7',
  scale: 'M12 3v18M5 21h14M3 7h18M6 7l-4 8h8zm12 0-4 8h8z',
  check: 'm5 12 4 4L19 6', shield: 'm12 22-3-2c-4-3-5-6-5-10V5l8-3 8 3v5c0 4-1 7-5 10zM8 12l3 3 5-6',
  more: 'M5 12h.01M12 12h.01M19 12h.01', copy: 'M9 9h12v12H9zM15 5V3H3v12h2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', close: 'm6 6 12 12M18 6 6 18',
  menu: 'M4 6h16M4 12h16M4 18h16', info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10h.01',
  spark: 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',
  cloud: 'M20 17a4 4 0 1 0-1.5-7.7A6.5 6.5 0 0 0 6 10a3.5 3.5 0 0 0 .5 7H20Z',
  trash: 'M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v6m4-6v6',
} as const
type IconName = keyof typeof paths
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={paths[name]} /></svg>
}

type Page = 'home' | 'dashboard' | 'references' | 'projects' | 'doi' | 'bibliography' | 'citation' | 'settings' | 'form'
type Translator = (id: string, en: string) => string
type DriveAction = 'save' | 'restore' | 'projects'
const pendingDriveKey = 'sitasiku-pending-drive-action'
const sources: Record<Kind, { label: [string, string]; icon: IconName; color: string }> = {
  book: { label: ['Buku', 'Book'], icon: 'book', color: 'bg-violet-100 text-violet-800' },
  journal: { label: ['Jurnal', 'Journal'], icon: 'file', color: 'bg-blue-100 text-blue-800' },
  website: { label: ['Website', 'Website'], icon: 'globe', color: 'bg-emerald-100 text-emerald-800' },
  thesis: { label: ['Skripsi / Tesis', 'Thesis'], icon: 'cap', color: 'bg-amber-100 text-amber-900' },
  law: { label: ['Hukum / Putusan', 'Law / Cases'], icon: 'scale', color: 'bg-rose-100 text-rose-800' },
}
const examples: Ref[] = restoreRefs([
  { ...blank, id: 'sample-1', kind: 'book', title: 'Designing for the Digital Age', author: 'Goodwin, Kim', year: '2009', publisher: 'Wiley' },
  { ...blank, id: 'sample-2', kind: 'journal', title: 'A Mathematical Theory of Communication', author: 'Shannon, Claude E.', year: '1948', journal: 'The Bell System Technical Journal', volume: '27', issue: '3', pages: '379–423', doi: '10.1002/j.1538-7305.1948.tb01338.x' },
  { ...blank, id: 'sample-3', kind: 'website', title: 'Web Content Accessibility Guidelines (WCAG) 2.2', author: 'World Wide Web Consortium', authors: [{ name: 'World Wide Web Consortium', organization: true }], year: '2023', url: 'https://www.w3.org/TR/2023/REC-WCAG22-20231005/' },
  { ...blank, id: 'sample-4', kind: 'book', title: 'The Elements of Typographic Style', author: 'Bringhurst, Robert', year: '1992', publisher: 'Hartley & Marks' },
])
const navigation: { key: Page; label: [string, string]; icon: IconName }[] = [
  { key: 'dashboard', label: ['Dasbor', 'Dashboard'], icon: 'grid' },
  { key: 'references', label: ['Referensi Saya', 'My References'], icon: 'library' },
  { key: 'projects', label: ['Proyek Saya', 'My Projects'], icon: 'folder' },
  { key: 'bibliography', label: ['Daftar Pustaka', 'Bibliography'], icon: 'list' },
  { key: 'citation', label: ['Kutipan / Catatan Kaki', 'Citations / Footnotes'], icon: 'quote' },
  { key: 'settings', label: ['Pengaturan', 'Settings'], icon: 'settings' },
]
const input = 'min-h-11 w-full rounded-lg border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted'
const card = 'rounded-2xl border border-line bg-white shadow-[0_2px_5px_#18203504]'
const control = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'
function Button({ children, onClick, tone = 'secondary', type = 'button', disabled = false }: { children: ReactNode; onClick?: () => void; tone?: 'primary' | 'secondary' | 'danger'; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`${control} ${tone === 'primary' ? 'bg-brand text-white hover:bg-indigo-700' : tone === 'danger' ? 'bg-red-700 text-white hover:bg-red-800' : 'border border-line bg-white text-ink hover:bg-slate-50'}`}>{children}</button>
}
function IconButton({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-indigo-50 hover:text-brand"><Icon name={icon} size={18} /></button>
}
function load<T,>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(`sitasiku-${key}`); return value ? JSON.parse(value) : fallback } catch { return fallback }
}
function pageFromHash(): Page {
  const hash = window.location.hash.slice(1)
  return ['home', 'dashboard', 'references', 'projects', 'doi', 'bibliography', 'citation', 'settings', 'form'].includes(hash) ? hash as Page : 'home'
}
function CitationText({ item, style, index }: { item: Ref; style: Style; index: number }) {
  return <>{citationParts(item, style, index).map((part, i) => part.italic ? <em key={i}>{part.text}</em> : <span key={i}>{part.text}</span>)}</>
}
function BookArt({ id = 'dash' }: { id?: string }) {
  return <svg viewBox="0 0 328 208" fill="none" aria-hidden="true" className="h-auto w-full">
    <defs>
      <linearGradient id={`${id}-cover`} x1="87" y1="61" x2="246" y2="166" gradientUnits="userSpaceOnUse"><stop stopColor="#887BF1"/><stop offset="1" stopColor="#4E42CF"/></linearGradient>
      <linearGradient id={`${id}-paper`} x1="160" y1="92" x2="275" y2="177" gradientUnits="userSpaceOnUse"><stop stopColor="white"/><stop offset="1" stopColor="#DDD9FF"/></linearGradient>
    </defs>
    <circle cx="171" cy="103" r="88" fill="#e8e4ff"/><circle cx="171" cy="103" r="102" stroke="#dcd6ff" strokeDasharray="4 6"/>
    <ellipse cx="174" cy="171" rx="109" ry="16" fill="#dcd5ff"/>
    <path d="M72 149l101-32 99 27-101 33z" fill="#7c6ce2"/><path d="M72 149v11l99 29v-12z" fill="#5848c7"/><path d="M171 177l101-33v10l-101 35z" fill="#a096ec"/>
    <path d="M67 123l103-35 107 33-104 40z" fill="#9585f4"/><path d="M72 127l100 34 99-36v16l-99 37-100-34z" fill="#f9f8ff"/><path d="M172 162v14m-93-41 85 29m14 4 86-32" stroke="#d4cef9" strokeWidth="1.5"/><path d="M67 141l105 37 105-38v5l-105 38-105-37z" fill="#6d5ad7"/>
    <path d="M70 75l86-31 25 16 32-17 63 28-10 59-91 36-97-36z" fill={`url(#${id}-cover)`}/>
    <path d="M78 71c37-17 69-15 97 6v79c-27-23-58-32-89-28z" fill={`url(#${id}-paper)`}/>
    <path d="M175 77c29-25 61-31 96-15l-11 62c-31 0-58 10-85 32z" fill="#fbfaff"/>
    <path d="M175 77v79m-80-67c25-3 45 4 65 17m-63-4c23-1 43 5 63 18m-61-5c22 1 43 8 57 17m35-33c20-14 40-20 64-18m-64 31c20-14 40-21 61-20m-61 32c18-13 38-20 58-21" stroke="#b9b0eb" strokeWidth="2.4" strokeLinecap="round"/>
    <path d="M225 65c6-3 12-3 19-3l-5 36-8-5-9 8z" fill="#826ef0"/>
    <path d="M52 59v20m-10-10h20m222-28v24m-12-12h24M66 102v10m-5-5h10m228 12v14m-7-7h14" stroke="#8170df" strokeWidth="2.5" strokeLinecap="round"/>
    <circle cx="102" cy="35" r="4" fill="#a291f0"/><circle cx="296" cy="90" r="4" fill="#a291f0"/><circle cx="42" cy="127" r="3" fill="#b1a5f7"/>
  </svg>
}
function Modal({ title, children, close, closeLabel }: { title: string; children: ReactNode; close: () => void; closeLabel: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => { const dialog = ref.current; dialog?.showModal(); return () => dialog?.close() }, [])
  return <dialog ref={ref} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); close() }} className="m-auto w-[min(94%,35rem)] max-h-[85vh] overflow-y-auto rounded-2xl border border-line bg-white p-6 text-ink shadow-xl backdrop:bg-slate-950/40">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 id={titleId} className="text-xl font-bold">{title}</h2><IconButton icon="close" label={closeLabel} onClick={close} /></div>{children}
  </dialog>
}

function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5 shrink-0"><path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5h6.6c3.8-3.5 6.1-8.6 6.1-14.8Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5A12.1 12.1 0 0 1 13 27.8H6.2V33A20 20 0 0 0 24 44Z"/><path fill="#FBBC05" d="M13 27.8a12 12 0 0 1 0-7.6V15H6.2a20 20 0 0 0 0 18Z"/><path fill="#EA4335" d="M24 12a10.9 10.9 0 0 1 7.7 3l5.8-5.8A20 20 0 0 0 6.2 15l6.8 5.2A11.9 11.9 0 0 1 24 12Z"/></svg>
}

function DrivePanel({ t, account, busy, onConnect, onSave, onRestore }: { t: Translator; account: boolean; busy: boolean; onConnect: () => void; onSave: () => void; onRestore: () => void }) {
  return <section className={`${card} grid gap-3 p-4.5`}>
    <div className="flex flex-wrap items-center gap-2.5"><span className="grid size-10 place-items-center rounded-xl bg-indigo-100 text-brand"><Icon name="cloud" /></span><h2 className="text-lg font-bold">Google Drive</h2></div>
    <p className="text-sm leading-6 text-muted">{t('Cadangan referensi dapat digabungkan secara manual lewat Google Drive.', 'Reference backups can be merged manually through Google Drive.')}</p>
    <a href="/privasi.html" className="w-fit text-sm font-semibold text-brand underline">{t('Selengkapnya', 'Learn more')}</a>
    <div className="flex flex-wrap gap-2">{account ? <><Button disabled={busy} onClick={onSave}><Icon name="cloud" size={17} />{t('Gabungkan & simpan ke Drive', 'Merge & save to Drive')}</Button><Button disabled={busy} onClick={onRestore}>{t('Gabungkan dari Drive', 'Merge from Drive')}</Button></> : <Button disabled={busy} onClick={onConnect}>{t('Masuk untuk memakai Drive', 'Sign in to use Drive')}</Button>}</div>
  </section>
}

type Field = Exclude<keyof Ref, 'id' | 'kind' | 'author' | 'authors' | 'number'>
type Errors = Partial<Record<Field, string>>
type Copy = (value: string, rich?: string) => void
const groupTitle = 'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line pb-2'
const formCard = 'min-w-0 rounded-xl border border-line bg-white p-4 sm:p-6'
const publicationFields: Record<Kind, Field[]> = {
    journal: ['journal', 'journalAbbrev', 'volume', 'issue', 'pages'], book: ['publisher', 'edition'],
  website: ['publisher', 'published'], thesis: ['publisher', 'thesisType'],
    law: ['regulationNumber', 'gazette', 'publisher', 'jurisdiction', 'court', 'caseNumber', 'reporter'],
}
function citationHtml(item: Ref, style: Style, index: number) {
  const p = document.createElement('p')
  for (const part of citationParts(item, style, index)) {
    const node = document.createElement(part.italic ? 'em' : 'span')
    node.textContent = part.text
    p.append(node)
  }
  return p.outerHTML
}

function ReferenceForm({ draft, errors, t, nextNumber, style, onField, onKind, onAuthors, onCancel, onSave, copy }: {
  draft: Ref; errors: Errors; t: Translator; nextNumber: number; style: Style; onField: (field: Field, value: string) => void
  onKind: (kind: Kind) => void; onAuthors: (rows: Author[]) => void; onCancel: () => void
  onSave: (event: FormEvent) => void; copy: Copy
}) {
  const rows = draft.authors ?? [{ name: '' }]
  const [extraLinks, setExtraLinks] = useState(false)
  const focusRow = useRef<number | null>(null)
  useEffect(() => {
    if (focusRow.current !== null) {
      document.getElementById(`author-name-${focusRow.current}`)?.focus()
      focusRow.current = null
    }
  }, [rows.length])
  const field = (key: Field, label: string, placeholder = '', type = 'text') => <div key={key} className="min-w-0">
    <label htmlFor={`field-${key}`} className="mb-1.5 block text-sm font-medium">{label}{(key === 'title' || key === 'year') && <span aria-hidden="true" className="ml-1 text-red-700">*</span>}</label>
    <input id={`field-${key}`} type={type} className={`${input} min-w-0 ${errors[key] ? 'border-red-700' : ''} ${key === 'doi' ? 'font-mono' : ''}`} value={draft[key]} required={key === 'title' || key === 'year'} placeholder={placeholder}
      inputMode={key === 'year' ? 'numeric' : key === 'doi' || key === 'url' ? 'url' : undefined} aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `error-${key}` : undefined} onChange={event => onField(key, event.target.value)} />
    {errors[key] && <p id={`error-${key}`} role="alert" className="mt-1.5 text-sm text-red-700">{errors[key]}</p>}
  </div>
  const details: Record<Kind, ReactNode> = {
    journal: <>{field('journal', t('Nama Jurnal', 'Journal Name'), t('Nama lengkap jurnal', 'Full journal name'))}{field('journalAbbrev', t('Singkatan jurnal resmi (opsional)', 'Official journal abbreviation (optional)'), t('Untuk Vancouver, AMA, dan ACS', 'For Vancouver, AMA, and ACS'))}<div className="grid grid-cols-3 gap-2 sm:gap-4">{field('volume', 'Volume', '12')}{field('issue', t('Nomor', 'Issue'), '2')}{field('pages', t('Halaman', 'Pages'), '45–58')}</div></>,
    book: <div className="grid gap-4 sm:grid-cols-2">{field('publisher', t('Penerbit', 'Publisher'))}{field('edition', t('Edisi', 'Edition'), t('Edisi ke-2', '2nd ed.'))}</div>,
    website: <div className="grid gap-4 sm:grid-cols-2">{field('publisher', t('Nama Situs', 'Website Name'))}{field('published', t('Tanggal Terbit', 'Publication Date'), '', 'date')}</div>,
    thesis: <div className="grid gap-4 sm:grid-cols-2">{field('publisher', t('Universitas', 'University'))}{field('thesisType', t('Jenis Tugas Akhir', 'Thesis Type'), t('Skripsi, tesis, atau disertasi', 'Bachelor’s, master’s, or doctoral thesis'))}</div>,
    law: <><p className="text-sm text-muted">{t('Untuk perkara, isi pengadilan, nomor perkara, dan reporter. Untuk peraturan, isi nomor peraturan dan lembaran negara. Periksa pedoman yurisdiksi yang berlaku.', 'For cases, add court, case number, and law reporter. For legislation, add regulation number and gazette. Check the applicable jurisdiction rules.')}</p>{field('jurisdiction', t('Yurisdiksi (opsional)', 'Jurisdiction (optional)'), t('mis. Indonesia', 'e.g. England and Wales'))}{field('court', t('Pengadilan (untuk perkara)', 'Court (for cases)'))}{field('caseNumber', t('Nomor Perkara', 'Case Number'))}{field('reporter', t('Rujukan Putusan / Reporter', 'Law Report / Reporter'))}{field('regulationNumber', t('Nomor Peraturan', 'Regulation Number'), t('Nomor 12', 'No. 12'))}{field('gazette', t('Lembaran / Berita Negara', 'State Gazette / Bulletin'))}</>,
  }
  const index = draft.number ?? nextNumber
  const ready = Boolean(draft.title.trim())
  const inText = shortCitation(draft, style, index)
  const previewFormats: (Style | 'in-text')[] = [...new Set<Style>(['APA 7', 'IEEE', style]), 'in-text']
  const showDoi = draft.kind === 'journal' || Boolean(draft.doi || errors.doi)
  const showUrl = draft.kind === 'website' || Boolean(draft.url || errors.url)
  return <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
    <form className={`${formCard} grid gap-6`} noValidate onSubmit={onSave}>
      <section aria-labelledby="main-fields" className="grid gap-4">
        <div className={groupTitle}><h2 id="main-fields" className="font-bold">{t('1. Informasi Utama', '1. Basic Information')}</h2></div>
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3 sm:gap-4"><div className="min-w-0"><label htmlFor="field-kind" className="mb-1.5 block text-sm font-medium">{t('Jenis Sumber', 'Source Type')}</label><select id="field-kind" className={`${input} min-w-0`} value={draft.kind} onChange={event => onKind(event.target.value as Kind)}>{kinds.map(kind => <option key={kind} value={kind}>{t(...sources[kind].label)}</option>)}</select></div>
          {field('year', draft.kind === 'law' ? t('Tahun Peraturan', 'Regulation Year') : t('Tahun Terbit', 'Year'), t('mis. 2024', 'e.g. 2024'))}
        </div>
        {field('title', t('Judul Sumber', 'Source Title'), t('Tulis judul lengkap sumber…', 'Enter the full source title…'))}
      </section>
      <section aria-labelledby="author-fields" className="grid gap-3">
        <div className={groupTitle}><h2 id="author-fields" className="font-bold">{t('2. Penulis atau Lembaga', '2. Authors or Organizations')}</h2><button type="button" className={`${control} bg-indigo-50 px-3 text-indigo-800 hover:bg-indigo-100`} onClick={() => { focusRow.current = rows.length; onAuthors([...rows, { name: '' }]) }}><Icon name="plus" size={16} />{t('Tambah Penulis', 'Add Author')}</button></div>
        <div className="grid gap-2">{rows.map((row, i) => {
          const change = (data: Author) => onAuthors(rows.map((item, j) => i === j ? data : item))
          return <div key={i} className="grid grid-cols-[minmax(0,1fr)_120px_44px] items-start gap-1.5 sm:gap-2">
            <label className="min-w-0"><span className="sr-only">{t(`Nama penulis atau lembaga ${i + 1}`, `Author or organization name ${i + 1}`)}</span><input id={`author-name-${i}`} className={`${input} min-w-0 px-2.5`} value={row.name} placeholder={row.organization ? t('Nama lembaga', 'Organization name') : t('Santoso, B.', 'Smith, A.')} aria-describedby="author-help" onChange={event => change({ ...row, name: event.target.value })} /></label>
            <label><span className="sr-only">{t(`Jenis penulis ${i + 1}`, `Author type ${i + 1}`)}</span><select className={`${input} px-2`} value={row.organization ? 'organization' : 'person'} onChange={event => change({ ...row, organization: event.target.value === 'organization' })}><option value="person">{t('Individu', 'Individual')}</option><option value="organization">{t('Lembaga', 'Organization')}</option></select></label>
            <button type="button" className="grid size-11 cursor-pointer place-items-center rounded-lg border border-line text-muted hover:bg-red-50 hover:text-red-800" aria-label={t(`Hapus penulis ${i + 1}`, `Remove author ${i + 1}`)} onClick={() => { if (rows.length === 1) document.getElementById('author-name-0')?.focus(); else focusRow.current = Math.min(i, rows.length - 2); onAuthors(rows.length === 1 ? [{ name: '' }] : rows.filter((_, j) => i !== j)) }}><Icon name="trash" size={17} /></button>
          </div>
        })}</div>
        <p id="author-help" className="text-sm leading-5 text-muted">{t('Gunakan “Nama Belakang, Inisial” untuk individu, atau nama resmi lengkap untuk lembaga.', 'Use “Last name, Initials” for individuals, or the full official name for organizations.')}</p>
      </section>
      <section aria-labelledby="publication-fields" className="grid gap-4">
        <div className={groupTitle}><h2 id="publication-fields" className="font-bold">{t('3. Detail Publikasi', '3. Publication Details')}</h2></div>
        {details[draft.kind]}
        {(showDoi || extraLinks) && field('doi', t('DOI (Opsional)', 'DOI (Optional)'), '10.21009/jtpi.2024.12204')}
        {(showUrl || extraLinks) && field('url', 'URL', 'https://…', 'url')}
        {(!showDoi || !showUrl) && <button type="button" aria-expanded={extraLinks} onClick={() => setExtraLinks(open => !open)} className="flex min-h-11 w-fit cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-brand hover:bg-indigo-50"><Icon name={extraLinks ? 'down' : 'plus'} size={16} />{extraLinks ? t('Sembunyikan kolom tautan kosong', 'Hide empty link fields') : t('Tautan tambahan', 'Additional links')}</button>}
      </section>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3"><Button onClick={onCancel}>{t('Batal', 'Cancel')}</Button><Button tone="primary" type="submit">{t('Simpan Referensi', 'Save Reference')}</Button></div>
    </form>
    <aside aria-labelledby="live-preview" className={`${formCard} grid gap-3 lg:sticky lg:top-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1"><h2 id="live-preview" className="text-lg font-bold tracking-tight">{t('Pratinjau Sitasi Langsung', 'Live Citation Preview')}</h2><span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">Real-time</span></div>
      {previewFormats.map(format => {
        const label = format === 'in-text' ? `${style}: ${style === 'OSCOLA' || style === 'Bluebook' ? t('Catatan Kaki', 'Footnote') : t('Kutipan Dalam Teks', 'In-text Citation')}` : `Format ${format}`
        return <section key={format} className="min-w-0 rounded-lg border border-line bg-canvas px-3.5 pb-3.5 pt-1.5 sm:px-4">
          <div className="flex min-w-0 items-center justify-between gap-2"><h3 className="text-sm font-semibold text-indigo-800">{label}</h3><button type="button" className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand enabled:cursor-pointer enabled:hover:bg-indigo-100 disabled:text-muted" disabled={!ready} aria-label={`${t('Salin', 'Copy')} ${label}`} onClick={() => format === 'in-text' ? copy(inText) : copy(plainCitation(draft, format, index), citationHtml(draft, format, index))}><Icon name="copy" size={15} />{t('Salin', 'Copy')}</button></div>
          <p className={`text-sm leading-6 wrap-anywhere ${format === 'APA 7' && ready ? 'pl-5 -indent-5' : ''} ${format === 'in-text' && ready ? 'font-mono' : ''} ${ready ? 'text-ink' : 'text-muted'}`}>{!ready ? t('Masukkan judul untuk melihat pratinjau.', 'Enter a title to see the preview.') : format === 'in-text' ? inText : <CitationText item={draft} style={format} index={index} />}</p>
        </section>
      })}
    </aside>
  </div>
}

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const [refs, setRefs] = useState<Ref[]>([])
  const [style, setStyle] = useState<Style>('APA 7')
  const [lang, setLang] = useState<'id' | 'en'>('id')
  const [profile, setProfile] = useState('general')
  const [projects, setProjects] = useState<Project[]>([])
  const [activeProjectId, setActiveProjectId] = useState('')
  const [newProjectName, setNewProjectName] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [workspaceReady, setWorkspaceReady] = useState(false)
  const [workspaceLoadError, setWorkspaceLoadError] = useState(false)
  const [workspaceBusy, setWorkspaceBusy] = useState(false)
  const [legacyAvailable, setLegacyAvailable] = useState(false)
  const cloud = useRef<(CloudWorkspace & { userId: string }) | null>(null)
  const saving = useRef(false)
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [authBusy, setAuthBusy] = useState(false)
  const [driveBusy, setDriveBusy] = useState(false)
  // Keep Google's short-lived provider token in memory only. Supabase can
  // refresh its own session without refreshing the Google Drive token.
  const driveAccess = useRef<{ token: string; expiresAt: number } | null>(
    (() => {
      const hash = new URLSearchParams(window.location.hash.slice(1))
      const token = hash.get('provider_token')
      return token ? { token, expiresAt: Date.now() + 50 * 60_000 } : null
    })(),
  )
  const [demoDialog, setDemoDialog] = useState<'clear' | 'account' | null>(null)
  const [pendingKind, setPendingKind] = useState<Kind | null>(null)
  const [mobile, setMobile] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Kind | 'all'>('all')
  const [tablePage, setTablePage] = useState(1)
  const [draft, setDraft] = useState<Ref>(blank)
  const [baseline, setBaseline] = useState(blank)
  const [doiFromForm, setDoiFromForm] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [dialog, setDialog] = useState<{ kind: 'actions' | 'delete' | 'import'; item: Ref } | null>(null)
  const [doi, setDoi] = useState('')
  const [doiState, setDoiState] = useState<{ status: 'idle' | 'loading' | 'error' | 'success'; result?: Ref; message?: string }>({ status: 'idle' })
  const [documentState, setDocumentState] = useState<{ status: 'idle' | 'reading' | 'searching' | 'error' | 'ready'; message?: string; results?: Ref[] }>({ status: 'idle' })
  const [ocrProgress, setOcrProgress] = useState(0)
  const documentInput = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  const [selected, setSelected] = useState('')
  const [selectedCitations, setSelectedCitations] = useState<string[]>([])
  const [citationPage, setCitationPage] = useState('')
  const [citationSearch, setCitationSearch] = useState('')
  const [showAddMenu, setShowAddMenu] = useState(false)
  const [openActionId, setOpenActionId] = useState('')
  const [citationMode, setCitationMode] = useState<'parenthetical' | 'narrative'>('parenthetical')
  const [toast, setToast] = useState('')
  const [toastLogin, setToastLogin] = useState(false)
  const [storageError, setStorageError] = useState(false)
  const [printReady, setPrintReady] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const importInput = useRef<HTMLInputElement>(null)
  const t = (id: string, en: string) => lang === 'id' ? id : en
  const kindName = (kind: Kind) => t(...sources[kind].label)
  const closeLabel = t('Tutup', 'Close')
  const account = Boolean(user)
  const hasForm = page === 'form' || (page === 'doi' && doiFromForm)
  const dirty = hasForm && JSON.stringify(draft) !== JSON.stringify(baseline)
  const leaveMessage = t('Perubahan belum disimpan. Tinggalkan formulir?', 'You have unsaved changes. Leave the form?')
  const nextNumber = maxNumber(refs) + 1
  useEffect(() => {
    setPage(pageFromHash())
    setDraft({ ...blank, authors: [{ name: '' }] })
    setBaseline({ ...blank, authors: [{ name: '' }] })
    setLoaded(true)
  }, [])
  useEffect(() => {
    if (!authReady) return
    cloud.current = null
    setWorkspaceReady(false)
    setWorkspaceLoadError(false)
    setRefs([])
    setProjects([])
    setActiveProjectId('')
    setNewProjectName('')
    setDialog(null)
    setSelectedCitations([])
    setDraft({ ...blank, authors: [{ name: '' }] })
    setBaseline({ ...blank, authors: [{ name: '' }] })
    if (!user) {
      setWorkspaceReady(true)
      return
    }
    let live = true
    void readWorkspace(user.id).then(result => {
      if (!live) return
      cloud.current = { ...result, userId: user.id }
      setRefs(result.data.refs)
      setProjects(result.data.projects)
      setStyle(result.data.style)
      setLang(result.data.lang)
      setProfile(result.data.profile)
      setActiveProjectId(result.data.projects[0]?.id ?? '')
      setWorkspaceLoadError(false)
      try { setLegacyAvailable(['sitasiku-refs', projectStorageKey(user.id), 'sitasiku-style', 'sitasiku-lang', 'sitasiku-profile', 'sitasiku-last-ieee'].some(key => localStorage.getItem(key) !== null)) }
      catch { setLegacyAvailable(false) }
      setWorkspaceReady(true)
    }).catch(() => {
      if (live) { setWorkspaceReady(false); setWorkspaceLoadError(true) }
    })
    return () => { live = false }
  }, [authReady, user?.id])
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true)
      return
    }
    let active = true
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return
      setUser(data.session?.user ?? null)
      if (data.session?.provider_token) driveAccess.current = { token: data.session.provider_token, expiresAt: Date.now() + 50 * 60_000 }
      setAuthReady(true)
      if (error) setToast(t('Status login Google tidak dapat dimuat. Coba segarkan halaman.', 'Could not load Google sign-in status. Please refresh the page.'))
    }).catch(() => {
      if (!active) return
      setAuthReady(true)
      setToast(t('Tidak dapat menghubungi Supabase. Coba lagi saat koneksi tersedia.', 'Could not reach Supabase. Please try again when connected.'))
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (session?.provider_token) driveAccess.current = { token: session.provider_token, expiresAt: Date.now() + 50 * 60_000 }
      if (!session) driveAccess.current = null
      setAuthReady(true)
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])
  useEffect(() => {
    if (!loaded) return
    document.documentElement.lang = lang
    document.title = 'SitasiKu — ' + (lang === 'id' ? 'Ruang kerja referensi' : 'Reference workspace')
  }, [loaded, lang])
  useEffect(() => {
    const onHash = () => {
      const next = pageFromHash()
      if (next === page) return
      if (dirty && !(doiFromForm && next === 'form') && !window.confirm(leaveMessage)) {
        window.history.replaceState(null, '', `#${page}`)
        return
      }
      if (!(doiFromForm && next === 'form')) {
        const empty = { ...blank, authors: [{ name: '' }] }
        setDraft(empty); setBaseline(empty); setErrors({}); setDoiFromForm(false)
      }
      setDialog(null); setOpenActionId('')
      setPage(next); setMobile(false)
    }
    const onUnload = (event: BeforeUnloadEvent) => { if (dirty) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('hashchange', onHash)
    if (dirty) window.addEventListener('beforeunload', onUnload)
    return () => { window.removeEventListener('hashchange', onHash); window.removeEventListener('beforeunload', onUnload) }
  }, [page, dirty, doiFromForm, leaveMessage])
  useEffect(() => { window.scrollTo(0, 0) }, [page])
  useEffect(() => { if (toast) { const timeout = window.setTimeout(() => { setToast(''); setToastLogin(false) }, toastLogin ? 10000 : 4200); return () => window.clearTimeout(timeout) } }, [toast, toastLogin])
  const navigate = (next: Page) => {
    if (window.location.hash !== `#${next}`) window.history.pushState(null, '', `#${next}`)
    setDialog(null); setOpenActionId('')
    setPage(next); setMobile(false)
  }
  const go = (next: Page) => {
    if (next !== page && dirty && !window.confirm(leaveMessage)) return
    if (next !== page && hasForm) {
      const empty = { ...blank, authors: [{ name: '' }] }
      setDraft(empty); setBaseline(empty); setErrors({}); setDoiFromForm(false)
    }
    navigate(next)
  }
  const closeDemo = () => setDemoDialog(null)
  const loginWithGoogle = async () => {
    if (!supabase) {
      setToast(t('Login Google belum dikonfigurasi. Admin perlu menambahkan URL dan publishable key Supabase.', 'Google sign-in is not configured. An admin must add the Supabase URL and publishable key.'))
      return
    }
    setAuthBusy(true)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        // OAuth returns its tokens in the URL fragment, so don't append the app's
        // own hash route here (that would produce an unparsable double fragment).
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
          queryParams: { prompt: 'select_account' },
        },
      })
      if (error) throw error
    } catch {
      setAuthBusy(false)
      setToast(t('Login Google gagal. Coba lagi atau periksa konfigurasi OAuth.', 'Google sign-in failed. Try again or check the OAuth configuration.'))
    }
  }
  const logout = async () => {
    if (!supabase) return
    setAuthBusy(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      driveAccess.current = null
      closeDemo()
      setToast(t('Anda sudah keluar.', 'You are signed out.'))
    } catch {
      setToast(t('Tidak dapat keluar dari akun. Coba lagi.', 'Could not sign out. Please try again.'))
    } finally {
      setAuthBusy(false)
    }
  }
  const connectDrive = async (action?: DriveAction) => {
    if (!supabase) return
    setDriveBusy(true)
    try {
      if (action && user) {
        try { sessionStorage.setItem(pendingDriveKey, JSON.stringify({ action, userId: user.id, at: Date.now() })) }
        catch { /* The user can retry the action after OAuth if session storage is unavailable. */ }
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${window.location.pathname}`,
          scopes: 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.appdata',
        },
      })
      if (error) throw error
    } catch {
      try { sessionStorage.removeItem(pendingDriveKey) } catch { /* Session storage unavailable. */ }
      setDriveBusy(false)
      setToast(t('Izin Drive gagal diminta. Coba lagi.', 'Could not request Drive permission. Try again.'))
    }
  }
  const driveToken = async () => {
    if (!supabase) return null
    if (driveAccess.current && driveAccess.current.expiresAt > Date.now()) return driveAccess.current.token
    const { data } = await supabase.auth.getSession()
    return data.session?.provider_token ?? null
  }
  const driveError = (error: unknown, action: DriveAction, mayRenew: boolean) => {
    if (error instanceof Error && error.message === 'DRIVE_AUTH') {
      driveAccess.current = null
      if (mayRenew) {
        setToast(t('Izin Drive kedaluwarsa. Memperbarui akses lalu melanjutkan…', 'Drive access expired. Renewing access and resuming…'))
        void connectDrive(action)
        return
      }
      setToast(t('Izin Drive masih gagal setelah diperbarui. Coba lagi nanti.', 'Drive access failed after renewal. Please try again later.'))
      return
    }
    setToast(t('Operasi Drive gagal. Periksa koneksi dan cadangan terakhir sebelum mencoba lagi.', 'Drive operation failed. Check your connection and latest backup before retrying.'))
  }
  const applyMergedRefs = async (result: MergeResult) => {
    if (!await persistRefs(result.refs)) return false
    setSelected('')
    return true
  }
  const mergeConfirmation = (result: MergeResult, saving: boolean) => window.confirm(t(
    `${saving ? 'Simpan ke Drive' : 'Gabungkan dari Drive'}: ${result.added} referensi baru, ${result.conflicts} versi berbeda akan disimpan sebagai salinan. Referensi akun tidak dihapus. Lanjutkan?`,
    `${saving ? 'Save to Drive' : 'Merge from Drive'}: ${result.added} new references, ${result.conflicts} different versions will be kept as copies. Account references will not be deleted. Continue?`,
  ))
  const saveDrive = async (mayRenew = true) => {
    setDriveBusy(true)
    try {
      const token = await driveToken()
      if (!token) { if (mayRenew) await connectDrive('save'); else driveError(new Error('DRIVE_AUTH'), 'save', false); return }
      const backup = await readBackup(token)
      const result = mergeReferences(refs, backup?.refs ?? [])
      if ((result.added || result.conflicts) && !mergeConfirmation(result, true)) return
      await saveBackup(token, { version: 1, refs: result.refs, style, lang, profile, savedAt: new Date().toISOString() })
      if (result.added || result.conflicts) {
        if (!await applyMergedRefs(result)) {
          setToast(t('Drive tersimpan, tetapi Supabase gagal menerima gabungan. Periksa data akun sebelum mencoba lagi.', 'Drive saved, but Supabase could not save the merge. Check account data before retrying.'))
          return
        }
      }
      setToast(t(`Cadangan tersimpan di Drive Saya/${driveFolder}/sitasiku-references.json.`, `Backup saved in My Drive/${driveFolder}/sitasiku-references.json.`))
    } catch (error) { driveError(error, 'save', mayRenew) } finally { setDriveBusy(false) }
  }
  const restoreDrive = async (mayRenew = true) => {
    setDriveBusy(true)
    try {
      const token = await driveToken()
      if (!token) { if (mayRenew) await connectDrive('restore'); else driveError(new Error('DRIVE_AUTH'), 'restore', false); return }
      const backup = await readBackup(token)
      if (!backup) { setToast(t('Belum ada salinan SitasiKu di Drive.', 'No SitasiKu backup found in Drive.')); return }
      const result = mergeReferences(refs, backup.refs)
      if (!result.added && !result.conflicts) { setToast(t('Referensi akun sudah mencakup salinan Drive.', 'Account references already include the Drive backup.')); return }
      if (!mergeConfirmation(result, false)) return
      if (await applyMergedRefs(result)) setToast(t('Referensi Drive digabungkan ke akun.', 'Drive references merged into your account.'))
    } catch (error) { driveError(error, 'restore', mayRenew) } finally { setDriveBusy(false) }
  }
  const syncProjects = async (mayRenew = true) => {
    if (!user) {
      setToast(t('Masuk dengan Google untuk menyinkronkan proyek.', 'Sign in with Google to sync projects.'))
      return
    }
    setDriveBusy(true)
    try {
      const token = await driveToken()
      if (!token) { if (mayRenew) await connectDrive('projects'); else driveError(new Error('DRIVE_AUTH'), 'projects', false); return }
      const [remote, referenceBackup] = await Promise.all([readProjectsBackup(token), readBackup(token)])
      const referenceMerge = mergeReferences(refs, referenceBackup?.refs ?? [])
      if ((referenceMerge.added || referenceMerge.conflicts) && !mergeConfirmation(referenceMerge, true)) return
      await saveBackup(token, { version: 1, refs: referenceMerge.refs, style, lang, profile, savedAt: new Date().toISOString() })
      if ((referenceMerge.added || referenceMerge.conflicts) && !await persistRefs(referenceMerge.refs)) {
        setToast(t('Referensi tersimpan di Drive, tetapi gagal digabungkan ke akun Supabase.', 'References were saved to Drive, but could not be merged into the Supabase account.'))
        return
      }
      const merged = mergeProjects(projects, remote ?? [])
      await saveProjectsBackup(token, merged)
      if (!await persistProjects(merged)) {
        setToast(t('Proyek tersimpan di Drive, tetapi gagal digabungkan ke akun Supabase.', 'Projects were saved to Drive, but could not be merged into the Supabase account.'))
        return
      }
      setToast(t('Proyek disinkronkan dengan Drive akun ini.', 'Projects synced with this account’s Drive.'))
    } catch (error) { driveError(error, 'projects', mayRenew) } finally { setDriveBusy(false) }
  }
  useEffect(() => {
    if (!loaded || !authReady || !user || !driveAccess.current) return
    let pending: { action: DriveAction; userId: string; at: number } | null = null
    try { pending = JSON.parse(sessionStorage.getItem(pendingDriveKey) ?? 'null') } catch { /* no pending action */ }
    if (!pending) return
    try { sessionStorage.removeItem(pendingDriveKey) } catch { /* no session storage */ }
    if (pending.userId !== user.id || Date.now() - pending.at > 10 * 60_000) return
    if (pending.action === 'save') void saveDrive(false)
    if (pending.action === 'restore') void restoreDrive(false)
    if (pending.action === 'projects') void syncProjects(false)
  }, [loaded, authReady, user])
  const drivePanel = () => <DrivePanel t={t} account={account} busy={driveBusy || authBusy} onConnect={() => void loginWithGoogle()} onSave={() => void saveDrive()} onRestore={() => void restoreDrive()} />
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ refs, style, lang, profile }, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url; anchor.download = 'sitasiku-referensi.json'; anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setToast(t('File ekspor disiapkan.', 'Export file prepared.'))
  }
  const changeKind = (kind: Kind) => {
    if (kind === draft.kind) return
    if (publicationFields[draft.kind].some(field => draft[field])) setPendingKind(kind)
    else setDraft({ ...draft, kind })
  }
  const edit = (item = blank, imported = false) => {
    if (!imported && dirty && !window.confirm(leaveMessage)) return
    const authors = getAuthors(item)
    const next: Ref = { ...item, authors: authors.length ? authors : [{ name: '' }], gazette: item.gazette || (item.kind === 'law' ? item.publisher : '') }
    setDraft(next); setBaseline(imported ? baseline : next)
    setErrors({}); setDialog(null); setDoiFromForm(false); navigate('form')
  }
  const openFormLookup = () => {
    request.current?.abort()
    setDoi(draft.doi); setDoiState({ status: 'idle' }); setDoiFromForm(true); navigate('doi')
  }
  const activeProject = projects.find(item => item.id === activeProjectId)
  const currentStyle = activeProject?.style ?? style
  const currentProfile = activeProject?.profile ?? profile
  const projectRefs = referencesForProject(refs, projects, activeProjectId)
  const ordered = [...projectRefs].sort((a, b) => isNumericStyle(currentStyle) ? (a.number ?? 0) - (b.number ?? 0) : (a.author || a.title).localeCompare(b.author || b.title, lang) || a.year.localeCompare(b.year) || a.title.localeCompare(b.title, lang))
  const exact = projectRefs.find(item => item.id === selected) ?? projectRefs[0]
  const filtered = projectRefs.filter(item => (filter === 'all' || filter === item.kind) && `${item.title} ${item.author} ${item.year}`.toLowerCase().includes(query.trim().toLowerCase()))
  const maxPage = Math.max(1, Math.ceil(filtered.length / 6))
  const currentPage = Math.min(tablePage, maxPage)
  const count = (kind: Kind) => refs.filter(item => item.kind === kind).length
  const pageTitle = page === 'form' ? (draft.id ? t('Edit Referensi', 'Edit Reference') : t('Tambah Referensi', 'Add Reference')) : page === 'doi' ? t('Impor dari DOI/PDF', 'Import DOI/PDF') : navigation.find(item => item.key === page)?.label[lang === 'id' ? 0 : 1] ?? ''
  const copy: Copy = async (value, rich) => {
    try {
      if (rich && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([value], { type: 'text/plain' }), 'text/html': new Blob([rich], { type: 'text/html' }) })])
        } catch { await navigator.clipboard.writeText(value) }
      } else await navigator.clipboard.writeText(value)
      setToast(t('Berhasil disalin ke papan klip.', 'Copied to clipboard.'))
    }
    catch { setToast(t('Tidak dapat menyalin otomatis. Pilih dan salin teks secara manual.', 'Could not copy automatically. Select and copy the text manually.')) }
  }
  const persistWorkspace = async (next: Workspace) => {
    const current = cloud.current
    if (!user || !current || current.userId !== user.id || saving.current) {
      setToast(t('Data belum siap atau sedang disimpan. Coba lagi sebentar.', 'Data is loading or being saved. Please try again shortly.'))
      return false
    }
    saving.current = true
    setWorkspaceBusy(true)
    try {
      const revision = await writeWorkspace(next, current.revision)
      if (cloud.current !== current) return false
      cloud.current = { data: next, revision, userId: user.id }
      setRefs(next.refs)
      setProjects(next.projects)
      setStyle(next.style)
      setLang(next.lang)
      setProfile(next.profile)
      setStorageError(false)
      return true
    } catch (error) {
      setStorageError(true)
      if (error instanceof Error && error.message.includes('WORKSPACE_CONFLICT')) {
        setToast(t('Data akun berubah di perangkat lain. Segarkan halaman sebelum menyimpan lagi.', 'Account data changed on another device. Refresh before saving again.'))
      } else setToast(t('Gagal menyimpan ke Supabase. Data di layar belum berubah; coba lagi.', 'Could not save to Supabase. On-screen data was not changed; try again.'))
      return false
    } finally {
      saving.current = false
      setWorkspaceBusy(false)
    }
  }
  const persistRefs = (items: Ref[], _newNumber?: number) => persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), refs: items })
  const persistProjects = (items: Project[]) => persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), projects: items })
  const updatePreference = (patch: Partial<Pick<Workspace, 'lang' | 'style' | 'profile'>>) =>
    persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), ...patch })
  const importLegacy = async () => {
    if (!user || !cloud.current) return
    const rawRefs = load<unknown>('refs', [])
    const oldRefs = restoreRefs(Array.isArray(rawRefs) ? rawRefs.filter((item): item is Ref => Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.title === 'string')) : [])
    const oldProjects = restoreProjects(load(projectStorageKey(user.id).slice('sitasiku-'.length), []))
    if (!window.confirm(t(
      `Impor ${oldRefs.length} referensi lama dan ${oldProjects.length} proyek dari browser ini ke akun Google yang sedang masuk? Data lama tidak terikat akun sebelumnya. Salinan browser hanya dihapus setelah data akun terverifikasi.`,
      `Import ${oldRefs.length} older references and ${oldProjects.length} projects from this browser into the signed-in Google account? Older data was not previously account-bound. The browser copy is deleted only after verifying account data.`,
    ))) return
    const mergedRefs = mergeReferences(refs, oldRefs).refs
    const mergedProjects = mergeProjects(projects, oldProjects)
    const importedPreferences = cloud.current.revision === 0
      ? { style: load<Style>('style', 'APA 7'), lang: load<'id' | 'en'>('lang', 'id'), profile: load('profile', 'general') }
      : {}
    if (!await persistWorkspace(restoreWorkspace({ ...cloud.current.data, ...importedPreferences, refs: mergedRefs, projects: mergedProjects }))) return
    try {
      const verified = await readWorkspace(user.id)
      if (verified.revision !== cloud.current?.revision || JSON.stringify(verified.data.refs) !== JSON.stringify(restoreRefs(mergedRefs)) ||
          JSON.stringify(verified.data.projects) !== JSON.stringify(restoreProjects(mergedProjects))) throw new Error('VERIFY_FAILED')
      const otherProjectKeys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
        .filter(key => key?.startsWith('sitasiku-projects-') && key !== projectStorageKey(user.id))
      const keys = [projectStorageKey(user.id), 'sitasiku-style', 'sitasiku-lang', 'sitasiku-profile', 'sitasiku-last-ieee']
      if (!otherProjectKeys.length) keys.push('sitasiku-refs')
      for (const key of keys) localStorage.removeItem(key)
      setLegacyAvailable(Boolean(otherProjectKeys.length && localStorage.getItem('sitasiku-refs')))
      setToast(otherProjectKeys.length
        ? t('Data akun dipindahkan. Referensi lama di browser dipertahankan untuk proyek akun lain yang belum dimigrasi.', 'Account data was migrated. Older browser references were retained for other accounts with projects not yet migrated.')
        : t('Data lama berhasil dipindahkan ke akun.', 'Older data was migrated to your account.'))
    } catch {
      setToast(t('Data sudah ditulis, tetapi verifikasi gagal. Salinan browser dipertahankan; coba lagi setelah memeriksa akun.', 'Data was written but verification failed. Browser copies were retained; retry after checking your account.'))
    }
  }
  const updateActiveProject = async (patch: Partial<Pick<Project, 'style' | 'profile'>>) => {
    if (!activeProjectId) return
    await persistProjects(projects.map(project => project.id === activeProjectId ? { ...project, ...patch } : project))
  }
  const createProject = async (event: FormEvent) => {
    event.preventDefault()
    const name = newProjectName.trim()
    if (!user || !name) return
    if (projects.some(project => project.name.toLowerCase() === name.toLowerCase())) {
      setToast(t('Nama proyek itu sudah digunakan.', 'That project name is already in use.'))
      return
    }
    const project: Project = { id: crypto.randomUUID(), name, refIds: [], style: 'APA 7', profile: 'general' }
    if (!await persistProjects([...projects, project])) return
    setNewProjectName('')
    setActiveProjectId(project.id)
  }
  const updateProjectReferences = (projectId: string, refId: string, included: boolean) => {
    if (!user) return false
    return persistProjects(projects.map(project => project.id === projectId ? setProjectReference(project, refId, included) : project))
  }
  const addReferenceToProject = async (item: Ref) => {
    const target = activeProjectId || projects[0]?.id
    if (!user || !target) {
      setToast(user
        ? t('Buat proyek terlebih dahulu untuk mengelompokkan referensi.', 'Create a project first to group this reference.')
        : t('Masuk dan buat proyek untuk mengelompokkan referensi.', 'Sign in and create a project to group this reference.'))
      setToastLogin(!user)
      return
    }
    if (await updateProjectReferences(target, item.id, true)) {
      setActiveProjectId(target)
      setToast(t('Referensi ditambahkan ke proyek.', 'Reference added to project.'))
    }
  }
  const includeInActiveProject = (refId: string) => {
    if (!user || !activeProjectId) return true
    return updateProjectReferences(activeProjectId, refId, true)
  }
  const deleteProject = async (project: Project) => {
    if (!window.confirm(t(`Hapus proyek “${project.name}”? Referensi di perpustakaan utama tetap ada.`, `Delete project “${project.name}”? References stay in the main library.`))) return
    if (await persistProjects(projects.filter(item => item.id !== project.id)) && activeProjectId === project.id) setActiveProjectId('')
  }
  const save = async (event: FormEvent) => {
    event.preventDefault()
    const next: typeof errors = {}
    if (!draft.title.trim()) next.title = t('Judul wajib diisi.', 'Enter a title.')
    if (!/^\d{4}$/.test(draft.year.trim())) next.year = t('Masukkan tahun dengan 4 angka.', 'Use a four-digit year.')
    if (draft.url.trim() && !validUrl(draft.url)) next.url = t('Masukkan URL lengkap (https://…).', 'Enter a full URL (https://…).')
    if (draft.doi.trim() && !validDoi(draft.doi)) next.doi = t('Masukkan DOI seperti 10.1234/contoh.', 'Enter a DOI such as 10.1234/example.')
    setErrors(next)
    if (Object.keys(next).length) { document.getElementById(`field-${Object.keys(next)[0]}`)?.focus(); return }
    if (!loaded) return
    const clean = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value])) as Ref
    clean.authors = getAuthors(draft).map(row => ({ ...row, name: row.name.trim() })).filter(row => row.name)
    clean.author = clean.authors.map(row => row.name).join('; ')
    clean.doi = normalizeDoi(clean.doi)
    const existing = refs.some(item => item.id === clean.id)
    clean.id = existing ? clean.id : crypto.randomUUID()
    clean.number = existing ? clean.number : nextNumber
    const items = existing ? refs.map(item => item.id === clean.id ? clean : item) : [clean, ...refs]
    const nextProjects = user && activeProjectId ? projects.map(project => project.id === activeProjectId ? setProjectReference(project, clean.id, true) : project) : projects
    if (!await persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), refs: items, projects: nextProjects })) return
    const linkedToProject = true
    setDraft(blank); setBaseline(blank); setDoiFromForm(false); setQuery(''); setFilter('all'); setTablePage(1)
    setToast(linkedToProject ? t('Referensi berhasil disimpan.', 'Reference saved.') : t('Referensi tersimpan, tetapi tidak tertaut ke proyek. Tambahkan lewat halaman Proyek.', 'Reference saved, but not linked to the project. Add it from the Projects page.')); navigate('references')
  }
  const importReferenceFile = async (file?: File) => {
    if (!file) return
    const contents = await file.text()
    const imported = /\.ris$/i.test(file.name) ? parseRis(contents) : parseBibtex(contents)
    if (!imported.length) {
      setImportMessage(t('Tidak ada entri yang dapat dibaca. Pilih file RIS atau BibTeX yang valid.', 'No readable entries found. Choose a valid RIS or BibTeX file.'))
      return
    }
    const duplicates = imported.filter(item => refs.some(existing =>
      (item.doi && normalizeDoi(item.doi) === normalizeDoi(existing.doi)) ||
      (item.title.toLowerCase() === existing.title.toLowerCase() && item.year === existing.year),
    ))
    if (duplicates.length && !window.confirm(t(`${duplicates.length} dari ${imported.length} entri mungkin duplikat. Tetap impor semuanya?`, `${duplicates.length} of ${imported.length} entries may be duplicates. Import all anyway?`))) return
    const items = imported.map((item, index) => ({ ...item, id: crypto.randomUUID(), number: nextNumber + index }))
    const nextProjects = projects.map(project => project.id === activeProjectId ? { ...project, refIds: [...new Set([...project.refIds, ...items.map(ref => ref.id)])] } : project)
    if (!await persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), refs: [...items, ...refs], projects: nextProjects })) return
    setImportMessage(t(`${items.length} referensi diimpor.${duplicates.length ? ` Periksa ${duplicates.length} kemungkinan duplikat.` : ''}`, `${items.length} references imported.${duplicates.length ? ` Review ${duplicates.length} possible duplicate(s).` : ''}`))
  }
  const lookup = async (event: FormEvent) => {
    event.preventDefault()
    request.current?.abort()
    const value = normalizeDoi(doi)
    if (!validDoi(value)) { setDoiState({ status: 'error', message: t('Masukkan DOI yang valid, misalnya 10.1038/nature12373.', 'Enter a valid DOI, for example 10.1038/nature12373.') }); return }
    const controller = new AbortController()
    request.current = controller
    setDoiState({ status: 'loading' })
    const timer = window.setTimeout(() => controller.abort('timeout'), 12000)
    try {
      const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(value)}`, { signal: controller.signal })
      if (response.status === 404) { setDoiState({ status: 'error', message: t('DOI tidak ditemukan di Crossref. Anda tetap dapat mengisi data secara manual.', 'DOI not found in Crossref. You can still enter the data manually.') }); return }
      if (!response.ok) throw new Error()
      const { message: work } = await response.json()
      if (controller.signal.aborted) return
      const kind: Kind = ['book', 'monograph', 'reference-book', 'book-chapter', 'edited-book'].includes(work.type) ? 'book' : work.type === 'dissertation' ? 'thesis' : ['journal-article', 'journal-issue'].includes(work.type) ? 'journal' : 'website'
      const textTitle = new DOMParser().parseFromString(work.title?.[0] ?? '', 'text/html').body.textContent ?? ''
      const authors: Author[] = (work.author ?? []).map((a: { given?: string; family?: string; name?: string }) => ({ name: a.name || [a.family, a.given].filter(Boolean).join(', '), organization: Boolean(a.name) })).filter((row: Author) => row.name)
      const parts: number[] = work.issued?.['date-parts']?.[0] ?? []
      setDoiState({ status: 'success', result: { ...blank, kind, title: textTitle, authors, author: authors.map(row => row.name).join('; '), year: String(parts[0] ?? ''), published: kind === 'website' && parts.length === 3 ? parts.map(x => String(x).padStart(2, '0')).join('-') : '', publisher: kind === 'thesis' ? work.institution?.[0]?.name ?? work.publisher ?? '' : work.publisher ?? '', journal: work['container-title']?.[0] ?? '', volume: work.volume ?? '', issue: work.issue ?? '', pages: work.page ?? '', url: work.URL ?? '', doi: work.DOI ?? value } })
    } catch {
      if (!controller.signal.aborted || controller.signal.reason === 'timeout') setDoiState({ status: 'error', message: t('Crossref tidak dapat dihubungi. Coba lagi atau isi data secara manual.', 'Could not reach Crossref. Try again or enter the data manually.') })
    } finally { window.clearTimeout(timer) }
  }
  const importDocument = async (file?: File) => {
    if (!file) return
    if (!isSupportedDocument(file)) {
      setDocumentState({ status: 'error', message: t(`Pilih file PDF atau gambar berukuran maksimal ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB.`, `Choose a PDF or image no larger than ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB.`) })
      return
    }
    setDocumentState({ status: 'reading', message: file.type.startsWith('image/') ? t('Membaca gambar dengan OCR…', 'Reading image with OCR…') : t('Membaca teks PDF…', 'Reading PDF text…') })
    setOcrProgress(0)
    try {
      const text = await extractDocumentText(file, setOcrProgress)
      const dois = extractDois(text)
      if (!dois.length) {
        setDocumentState({ status: 'error', message: t('Tidak ditemukan DOI yang dapat dibaca. PDF hasil pindai atau gambar perlu teks yang jelas; coba ketik DOI secara manual.', 'No readable DOI found. Scanned PDFs or images need clear text; try entering the DOI manually.') })
        return
      }
      setDocumentState({ status: 'searching', message: t(`Memeriksa ${dois.length} DOI di Crossref…`, `Checking ${dois.length} DOI(s) with Crossref…`) })
      const results: Ref[] = []
      for (const value of dois) {
        try {
          const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(value)}`)
          if (!response.ok) continue
          const { message: work } = await response.json()
          const kind: Kind = ['book', 'monograph', 'reference-book', 'book-chapter', 'edited-book'].includes(work.type) ? 'book' : work.type === 'dissertation' ? 'thesis' : ['journal-article', 'journal-issue'].includes(work.type) ? 'journal' : 'website'
          const authors: Author[] = (work.author ?? []).map((author: { given?: string; family?: string; name?: string }) => ({ name: author.name || [author.family, author.given].filter(Boolean).join(', '), organization: Boolean(author.name) })).filter((author: Author) => author.name)
          const parts: number[] = work.issued?.['date-parts']?.[0] ?? []
          const title = new DOMParser().parseFromString(work.title?.[0] ?? '', 'text/html').body.textContent ?? ''
          if (!title) continue
          results.push({ ...blank, kind, title, authors, author: authors.map(author => author.name).join('; '), year: String(parts[0] ?? ''), published: kind === 'website' && parts.length === 3 ? parts.map(value => String(value).padStart(2, '0')).join('-') : '', publisher: kind === 'thesis' ? work.institution?.[0]?.name ?? work.publisher ?? '' : work.publisher ?? '', journal: work['container-title']?.[0] ?? '', volume: work.volume ?? '', issue: work.issue ?? '', pages: work.page ?? '', url: work.URL ?? '', doi: work.DOI ?? value })
        } catch { /* Keep processing the other DOI candidates. */ }
      }
      setDocumentState(results.length
        ? { status: 'ready', message: t(`Ditemukan ${results.length} kandidat. Tinjau dan pilih satu per satu; hasil belum disimpan.`, `${results.length} candidate(s) found. Review and choose them one by one; nothing has been saved yet.`), results }
        : { status: 'error', message: t('DOI terdeteksi, tetapi tidak ada metadata yang cocok di Crossref. Anda dapat mencari DOI manual.', 'DOIs were detected, but Crossref returned no matching metadata. You can look up a DOI manually.') })
    } catch (error) {
      setDocumentState({ status: 'error', message: error instanceof Error && error.message === 'UNSUPPORTED_DOCUMENT'
        ? t('Format tidak didukung. Pilih hanya PDF atau gambar.', 'Unsupported format. Choose only a PDF or image.')
        : t('Dokumen tidak dapat dibaca. Coba PDF teks atau gambar yang jelas, atau cari DOI manual.', 'Could not read the document. Try a text PDF or clear image, or look up a DOI manually.') })
    }
  }
  const citationItems = projectRefs.filter(item => selectedCitations.includes(item.id))
  // Keep the reference action shortcuts aligned with the project's selected style.
  const apaInText = (item: Ref, narrative = false, _conjunction = ' and ') =>
    shortCitation(item, currentStyle, item.number ?? 1, narrative)
  const cite = !citationItems.length ? ''
    : currentStyle === 'IEEE' ? `[${citationItems.map(item => item.number).join(', ')}]${citationPage ? `, p. ${citationPage}` : ''}`
    : currentStyle === 'Vancouver' || currentStyle === 'ACS'
      ? `(${citationItems.map(item => item.number).join(', ')})${citationPage ? `, p. ${citationPage}` : ''}`
      : currentStyle === 'AMA' ? citationItems.map(item => item.number).join(', ') + (citationPage ? `(p${citationPage})` : '')
      : currentStyle === 'OSCOLA' || currentStyle === 'Bluebook'
        ? citationItems.map(item => shortCitation(item, currentStyle, item.number ?? 1, false, citationPage)).join('; ')
        : citationMode === 'narrative'
          ? citationItems.map(item => shortCitation(item, currentStyle, item.number ?? 1, true, citationPage)).join('; ')
          : `(${citationItems.map(item => shortCitation(item, currentStyle, item.number ?? 1, false, citationPage).replace(/^\(|\)$/g, '')).join('; ')})`
  const bibliography = ordered.map(item => plainCitation(item, currentStyle, item.number ?? 1)).join('\n\n')
  const copyBibliography = () => copy(bibliography, ordered.map(item => citationHtml(item, currentStyle, item.number ?? 1)).join(''))
  const download = () => {
    setPrintReady(true)
    setToast(t('Pilih “Simpan sebagai PDF” pada dialog cetak.', 'Choose “Save as PDF” in the print dialog.'))
    setTimeout(() => window.print(), 100)
  }
  const downloadDocx = () => {
    const paragraphs = [activeProject?.name ?? t('Daftar Pustaka', 'References'), ...ordered.map(item => plainCitation(item, currentStyle, item.number ?? 1))]
    const bytes = makeDocx(paragraphs)
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${(activeProject?.name || 'sitasiku-daftar-pustaka').replace(/[<>:"/\\|?*]/g, '-').trim()}.docx`
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const brand = (destination: Page) => <a href={`#${destination}`} onClick={event => { event.preventDefault(); go(destination) }} className="inline-flex min-h-11 items-center gap-2.5 rounded-lg"><span className="grid size-9 place-items-center rounded-[11px] bg-brand text-white shadow-sm"><Icon name="logo" size={20} /></span><span className="text-[21px] font-extrabold tracking-[-0.06em]">Sitasi<span className="text-brand">Ku</span></span></a>
  const badges = (kind: Kind) => <span className={`inline-flex max-w-full items-center rounded-md px-2.5 py-1 text-xs font-semibold ${sources[kind].color}`}>{kindName(kind)}</span>
  const empty = (isFiltered = false) => <div className="grid justify-items-center gap-3 px-6 py-12 text-center"><span className="grid size-12 place-items-center rounded-xl bg-indigo-50 text-brand"><Icon name={isFiltered ? 'search' : 'library'} /></span><p className="font-bold">{isFiltered ? t('Tidak ada hasil', 'No results') : t('Belum ada referensi', 'No references yet')}</p><p className="max-w-sm text-sm text-muted">{isFiltered ? t('Coba kata kunci atau jenis sumber lain.', 'Try another keyword or source type.') : t('Tambahkan sumber pertama untuk mulai menyusun sitasi Anda.', 'Add your first source to start creating citations.')}</p>{isFiltered ? <Button onClick={() => { setQuery(''); setFilter('all'); setTablePage(1) }}>{t('Reset filter', 'Reset filters')}</Button> : <Button tone="primary" onClick={() => edit()}><Icon name="plus" size={17} />{t('Tambah Referensi', 'Add Reference')}</Button>}</div>
  const table = (items: Ref[]) => <>{items.length ? <table className="w-full table-fixed text-left text-sm"><thead className="bg-[#f8f9fd] text-muted"><tr><th scope="col" className="w-[59%] px-4 py-3 font-semibold sm:px-5">{t('Judul Referensi', 'Reference Title')}</th><th scope="col" className="hidden w-[13%] px-2 py-3 font-semibold sm:table-cell">{t('Tahun', 'Year')}</th><th scope="col" className="w-[26%] px-1 py-3 font-semibold sm:w-[19%]">{t('Jenis', 'Type')}</th><th scope="col" className="w-[52px] text-center"><span className="sr-only">{t('Aksi', 'Actions')}</span></th></tr></thead><tbody className="divide-y divide-line">{items.map(item => <tr key={item.id} className="hover:bg-slate-50/70"><td className="px-4 py-3 sm:px-5"><div className="flex items-center gap-3"><span className={`hidden size-9 shrink-0 place-items-center rounded-lg sm:grid ${sources[item.kind].color}`}><Icon name={sources[item.kind].icon} size={17} /></span><button onClick={() => setDialog({ kind: 'actions', item })} title={item.title} aria-label={item.title} className="grid min-h-11 min-w-0 cursor-pointer content-center text-left hover:text-brand"><span className="truncate font-semibold">{item.title}</span><span className="mt-0.5 truncate text-sm text-muted">{item.author || '—'}<span className="sm:hidden">{item.year ? ` · ${item.year}` : ''}</span></span></button></div></td><td className="hidden px-2 text-muted sm:table-cell">{item.year || '—'}</td><td className="px-1">{badges(item.kind)}</td><td className="text-center"><div className="relative inline-block text-left"><button type="button" aria-label={`${t('Aksi untuk', 'Actions for')} ${item.title}`} aria-haspopup="menu" aria-expanded={openActionId === item.id} onClick={() => setOpenActionId(id => id === item.id ? '' : item.id)} onKeyDown={event => { if (event.key === 'Escape') setOpenActionId('') }} className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-indigo-50 hover:text-brand"><Icon name="more" size={18} /></button>{openActionId === item.id && <div role="menu" className="absolute right-0 z-30 mt-1 grid min-w-44 rounded-xl border border-line bg-white p-1.5 shadow-lg"><button role="menuitem" className="min-h-10 rounded-lg px-3 text-left text-sm hover:bg-indigo-50" onClick={() => { const value = currentStyle === 'IEEE' ? `[${item.number}]` : apaInText(item, false, t(' dan ', ' and ')); void copy(value); setOpenActionId('') }}>{t('Salin kutipan', 'Copy citation')}</button><button role="menuitem" className="min-h-10 rounded-lg px-3 text-left text-sm hover:bg-indigo-50" onClick={() => { setOpenActionId(''); edit(item) }}>{t('Edit', 'Edit')}</button><button role="menuitem" className="min-h-10 rounded-lg px-3 text-left text-sm hover:bg-indigo-50" onClick={() => { addReferenceToProject(item); setOpenActionId('') }}>{t('Tambah ke proyek', 'Add to project')}</button><button role="menuitem" className="min-h-10 rounded-lg px-3 text-left text-sm text-red-700 hover:bg-red-50" onClick={() => { setOpenActionId(''); setDialog({ kind: 'delete', item }) }}>{t('Hapus', 'Delete')}</button></div>}</div></td></tr>)}</tbody></table> : empty(Boolean(refs.length))}</>
   const styleSelect = (id: string) => <select id={id} className={input} value={currentStyle} disabled={workspaceBusy} onChange={event => void (activeProject ? updateActiveProject({ style: event.target.value as Style }) : updatePreference({ style: event.target.value as Style }))}>{styles.map(option => <option key={option} value={option}>{option}</option>)}</select>
  const profileSelect = (id: string) => <select id={id} className={input} value={currentProfile} disabled={workspaceBusy} onChange={event => void (activeProject ? updateActiveProject({ profile: event.target.value }) : updatePreference({ profile: event.target.value }))}><option value="general">{t('Umum (standar)', 'General (standard)')}</option><option value="campus">{t('Kampus · spasi ganda', 'Campus · double-spaced')}</option></select>
  const fieldLabel = 'mb-2 block text-sm font-semibold'
  const heading = (title: string, description: string, action?: ReactNode) => <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-[32px] leading-tight font-extrabold tracking-[-0.045em]">{title}</h1><p className="mt-2 text-sm leading-relaxed text-muted">{description}</p></div>{action}</div>
  const addButton = <div className="relative"><details className="group"><summary className={`${control} cursor-pointer list-none bg-brand text-white hover:bg-indigo-700`}><Icon name="plus" size={18} />{t('Tambah', 'Add')}<Icon name="down" size={15} /></summary><div className="absolute right-0 z-20 mt-2 grid min-w-52 gap-1 rounded-xl border border-line bg-white p-2 shadow-lg"><button className="min-h-10 rounded-lg px-3 text-left text-sm hover:bg-indigo-50" onClick={() => go('doi')}>{t('Impor dari DOI', 'Import by DOI')}</button><button className="min-h-10 rounded-lg px-3 text-left text-sm hover:bg-indigo-50" onClick={() => documentInput.current?.click()}>{t('Unggah PDF / gambar', 'Upload PDF / image')}</button><button className="min-h-10 rounded-lg px-3 text-left text-sm hover:bg-indigo-50" onClick={() => edit()}>{t('Isi manual', 'Enter manually')}</button></div></details></div>
  const projectFilter = (id: string) => <label className="min-w-48"><span className={fieldLabel}>{t('Proyek aktif', 'Active project')}</span><select id={id} className={input} value={activeProjectId} onChange={event => { setActiveProjectId(event.target.value); setSelected('') }}><option value="">{t('Semua referensi', 'All references')}</option>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
  const documentUploadPanel = <section className={`${card} grid gap-3 p-4`}><div><h2 className="font-bold">{t('Tambah dari PDF atau gambar', 'Add from PDF or image')}</h2><p className="mt-1 text-sm leading-6 text-muted">{t('Pilih dokumen maksimal 20 MB. DOI dibaca otomatis dan dicocokkan ke Crossref. Kandidat ditinjau sebelum ditambahkan.', 'Choose a document up to 20 MB. DOIs are detected and matched with Crossref. Review candidates before adding.')}</p></div><Button disabled={documentState.status === 'reading' || documentState.status === 'searching'} onClick={() => documentInput.current?.click()}><Icon name="file" size={17} />{documentState.status === 'reading' || documentState.status === 'searching' ? t('Membaca dokumen…', 'Reading document…') : t('Pilih PDF atau gambar', 'Choose PDF or image')}</Button>{documentState.status !== 'idle' && <p role={documentState.status === 'error' ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${documentState.status === 'error' ? 'bg-red-50 text-red-800' : 'bg-indigo-50 text-indigo-950'}`}>{documentState.message}{documentState.status === 'reading' && ocrProgress > 0 ? ` ${ocrProgress}%` : ''}</p>}{documentState.results?.map((item, index) => <article key={`${item.doi}-${index}`} className="rounded-xl border border-line p-4"><div className="mb-2">{badges(item.kind)}</div><h3 className="font-bold break-words">{item.title}</h3><p className="mt-1 text-sm leading-6 text-muted">{[item.author, item.year, item.journal || item.publisher, item.doi].filter(Boolean).join(' · ')}</p><Button tone="primary" onClick={() => { setDialog({ kind: 'import', item }); setDocumentState(previous => ({ ...previous, results: previous.results?.filter((_, resultIndex) => resultIndex !== index) })) }}>{t('Tinjau & gunakan', 'Review & use')}</Button></article>)}</section>
  const sections = {
    projects: <>{heading(t('Proyek Saya', 'My Projects'), t('Setiap proyek punya referensi, gaya sitasi, dan daftar pustaka sendiri.', 'Each project has its own references, citation style, and bibliography.'))}
      {!account ? <section className={`${card} grid max-w-2xl gap-3 p-5`}><p className="text-sm leading-6 text-muted">{t('Masuk dengan akun Google untuk menggunakan proyek. Proyek tersimpan otomatis di akun Anda.', 'Sign in with Google to use projects. Projects are saved automatically to your account.')}</p><Button tone="primary" onClick={() => void loginWithGoogle()}><GoogleMark />{t('Masuk dengan Google', 'Sign in with Google')}</Button></section> : <div className="grid max-w-4xl gap-4">
        <form onSubmit={createProject} className={`${card} flex flex-wrap items-end gap-3 p-4`}><label className="min-w-48 flex-1"><span className={fieldLabel}>{t('Nama proyek baru', 'New project name')}</span><input className={input} value={newProjectName} maxLength={80} onChange={event => setNewProjectName(event.target.value)} placeholder={t('Contoh: Artikel metode penelitian', 'Example: Research methods paper')} /></label><Button type="submit" tone="primary" disabled={!newProjectName.trim()}><Icon name="plus" size={17} />{t('Buat Proyek', 'Create Project')}</Button><Button disabled={driveBusy || authBusy} onClick={() => void syncProjects()}><Icon name="cloud" size={17} />{driveBusy ? t('Menyinkronkan…', 'Syncing…') : t('Sinkronkan dengan Drive', 'Sync with Drive')}</Button></form>
        {projects.length === 0 ? <section className={`${card} p-5 text-sm leading-6 text-muted`}>{t('Belum ada proyek. Buat proyek untuk mengelompokkan referensi tanpa menggandakan atau menghapusnya dari koleksi utama.', 'No projects yet. Create one to group references without duplicating or removing them from your main library.')}</section> : <section className={`${card} grid gap-4 p-4`}>
          <div className="flex flex-wrap items-end gap-3"><label className="min-w-48 flex-1"><span className={fieldLabel}>{t('Proyek aktif', 'Active project')}</span><select className={input} value={activeProjectId} onChange={event => setActiveProjectId(event.target.value)}>{projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>{activeProject && <><label className="min-w-36"><span className={fieldLabel}>{t('Gaya sitasi', 'Citation style')}</span>{styleSelect('project-style')}</label><label className="min-w-44"><span className={fieldLabel}>{t('Profil daftar pustaka', 'Bibliography profile')}</span>{profileSelect('project-profile')}</label><Button onClick={() => deleteProject(activeProject)}>{t('Hapus Proyek', 'Delete Project')}</Button></>}</div>
          {activeProject && <><p className="text-sm text-muted">{activeProject.refIds.length} {t('referensi dalam proyek. Pilih dari perpustakaan; melepasnya dari proyek tidak menghapus referensi utama.', 'references in this project. Select from the library; removing one from a project does not delete the main reference.')}</p><div className="max-h-[28rem] overflow-y-auto divide-y divide-line rounded-xl border border-line">{refs.length ? refs.map(ref => <label key={ref.id} className="flex cursor-pointer items-start gap-3 p-3 hover:bg-slate-50"><input className="mt-1 size-4 accent-indigo-700" type="checkbox" checked={activeProject.refIds.includes(ref.id)} onChange={event => updateProjectReferences(activeProject.id, ref.id, event.target.checked)} /><span className="min-w-0"><span className="block font-semibold">{ref.title}</span><span className="mt-0.5 block text-sm text-muted">{[ref.author, ref.year, ref.doi].filter(Boolean).join(' · ') || t('Metadata belum lengkap', 'Incomplete metadata')}</span></span></label>) : <p className="p-4 text-sm text-muted">{t('Koleksi utama belum memiliki referensi.', 'The main library has no references yet.')}</p>}</div><div className="flex flex-wrap gap-2"><Button tone="primary" onClick={() => go('references')}>{t('Buka referensi proyek', 'Open project references')}<Icon name="arrow" size={17} /></Button><Button onClick={() => go('doi')}><Icon name="file" size={17} />{t('Tambah dari PDF / gambar', 'Add from PDF / image')}</Button></div>{documentUploadPanel}</>}
        <p className="text-xs leading-5 text-muted">{t('Sinkron manual memakai Drive Saya/SitasiKu/sitasiku-projects.json dan cadangan referensi. Proyek, tautan, serta metadata referensi digabungkan; konflik meminta konfirmasi. Pada perangkat lain, gunakan tombol ini setelah login ke akun Google yang sama.', 'Manual sync uses My Drive/SitasiKu/sitasiku-projects.json and the reference backup. Projects, links, and reference metadata are merged; conflicts require confirmation. On another device, use this button after signing in to the same Google account.')}</p>
        </section>}
        <p className="text-sm text-muted">{t('Proyek tersimpan otomatis di akun Supabase. Google Drive hanya untuk cadangan tambahan yang Anda jalankan sendiri.', 'Projects save automatically to your Supabase account. Google Drive is only an optional manual backup.')}</p>
      </div>}</>,
    dashboard: <>{heading(t('Dasbor', 'Dashboard'), t('Ringkasan ruang kerja referensi akademik Anda.', 'An overview of your academic reference workspace.'), addButton)}
      <section className="relative isolate overflow-hidden rounded-[20px] border border-[#e2dcff] bg-[#f0edff] px-6 py-7 sm:px-8 sm:py-8 lg:flex lg:min-h-[224px] lg:items-center">
        <div className="relative z-10 max-w-[505px] lg:w-[62%]"><span className="inline-flex items-center gap-1.5 rounded-full border border-[#dcd4ff] bg-white/70 px-2.5 py-1 text-xs font-bold tracking-[0.07em] text-indigo-800"><Icon name="spark" size={13} />{t('RUANG KERJA AKADEMIK', 'ACADEMIC WORKSPACE')}</span><h2 className="mt-3 text-[28px] leading-tight font-extrabold tracking-[-0.045em] text-[#24204e] sm:text-[34px]">{t('Selamat datang di SitasiKu!', 'Welcome to SitasiKu!')}</h2><p className="mt-2 max-w-[360px] text-sm leading-6 text-[#504875]">{t('Kelola referensi, buat kutipan, dan susun daftar pustaka dalam satu ruang kerja.', 'Manage references, create citations, and build your bibliography in one workspace.')}</p><div className="mt-3"><button onClick={() => go('doi')} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg text-sm font-bold text-indigo-800 hover:underline"><Icon name="search" size={17} />{t('Temukan referensi lewat DOI', 'Find a reference by DOI')}<Icon name="arrow" size={16} /></button></div></div>
        <div className="pointer-events-none absolute -right-2 bottom-0 hidden w-[34%] min-w-[230px] md:block lg:right-7 lg:w-[32%]"><BookArt /></div>
      </section>
      <section className="mt-7" aria-labelledby="overview"><div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h2 id="overview" className="text-lg font-bold tracking-tight">{t('Ringkasan Referensi', 'Reference Overview')}</h2><span className="text-sm text-muted">{t('Berdasarkan jenis sumber', 'By source type')}</span></div><div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {([{ icon: 'library', color: 'bg-indigo-100 text-indigo-800', label: t('Total Referensi', 'Total References'), value: refs.length }, ...(['book', 'journal'] as const).map(kind => ({ ...sources[kind], label: kindName(kind), value: count(kind) })), { icon: 'globe', color: 'bg-emerald-100 text-emerald-800', label: t('Sumber Lain', 'Other Sources'), value: count('website') + count('thesis') + count('law') }] as { icon: IconName; color: string; label: string; value: number }[]).map(metric => <div key={metric.label} className={`${card} flex min-w-0 items-center gap-3 p-3.5 sm:gap-4 sm:p-4`}><span className={`grid size-10 shrink-0 place-items-center rounded-xl sm:size-11 ${metric.color}`}><Icon name={metric.icon} size={20} /></span><div className="min-w-0"><p className="text-sm leading-tight font-medium text-muted">{metric.label}</p><p className="mt-1 text-[25px] leading-none font-extrabold tracking-tight">{metric.value}</p></div></div>)}
      </div></section>
      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_268px]">
        <section className={`${card} min-w-0 overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-x-3 px-5 py-3"><div><h2 className="text-lg font-bold tracking-tight">{t('Referensi Terbaru', 'Recent References')}</h2><p className="mt-1 text-sm text-muted">{t('Sumber yang terakhir ditambahkan.', 'Your most recently added sources.')}</p></div><button onClick={() => go('references')} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg text-sm font-bold text-brand hover:underline">{t('Lihat semua', 'View all')}<Icon name="arrow" size={16} /></button></div>{table(refs.slice(0, 4))}</section>
        
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">{drivePanel()}<section className={`${card} grid content-start gap-3 p-4.5`}><h2 className="text-lg font-bold">{t('Akses Cepat', 'Quick Actions')}</h2><p className="text-sm text-muted">{t('Lanjutkan dari referensi ke daftar pustaka atau kutipan.', 'Go from references to a bibliography or citation.')}</p><div className="flex flex-wrap gap-2"><Button onClick={() => go('bibliography')}><Icon name="list" size={17} />{t('Daftar Pustaka', 'Bibliography')}</Button><Button onClick={() => go('citation')}><Icon name="quote" size={17} />{t('Buat Kutipan', 'Create Citation')}</Button></div></section></div>
    </>,
    references: <>{heading(t('Referensi Saya', 'My References'), t('Cari, filter, dan kelola semua sumber akademik Anda.', 'Search, filter, and manage all your academic sources.'), addButton)}
      <section className={`${card} overflow-hidden`}><div className="flex flex-wrap items-end gap-3 p-4">{account && projectFilter('references-project')}<label className="relative min-w-0 flex-1 basis-64"><span className="sr-only">{t('Cari referensi', 'Search references')}</span><span className="pointer-events-none absolute top-3 left-3 text-muted"><Icon name="search" size={18} /></span><input className={`${input} pl-10`} placeholder={t('Cari judul, penulis, atau tahun…', 'Search title, author, or year…')} value={query} onChange={event => { setQuery(event.target.value); setTablePage(1) }} /></label><label className="basis-44"><span className="sr-only">{t('Filter jenis sumber', 'Filter source type')}</span><select className={input} value={filter} onChange={event => { setFilter(event.target.value as Kind | 'all'); setTablePage(1) }}><option value="all">{t('Semua jenis', 'All source types')}</option>{kinds.map(kind => <option key={kind} value={kind}>{kindName(kind)}</option>)}</select></label><Button onClick={() => importInput.current?.click()}><Icon name="file" size={17} />{t('Impor RIS / BibTeX', 'Import RIS / BibTeX')}</Button></div>{importMessage && <p role="status" className="mx-4 mb-3 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-950">{importMessage}</p>}
        {table(filtered.slice((currentPage - 1) * 6, currentPage * 6))}
        {!!filtered.length && <div className="flex items-center justify-between border-t border-line px-4 py-2 text-sm text-muted"><span>{filtered.length} {t('referensi', 'references')}</span><div className="flex items-center gap-1"><IconButton icon="left" label={t('Halaman sebelumnya', 'Previous page')} onClick={() => setTablePage(Math.max(1, currentPage - 1))} /><span>{currentPage} / {maxPage}</span><IconButton icon="right" label={t('Halaman berikutnya', 'Next page')} onClick={() => setTablePage(Math.min(maxPage, currentPage + 1))} /></div></div>}
      </section></>,
    form: <ReferenceForm draft={draft} errors={errors} nextNumber={nextNumber} style={currentStyle} t={t} onField={(field, value) => { setDraft(previous => ({ ...previous, [field]: value })); setErrors(previous => ({ ...previous, [field]: undefined })) }} onAuthors={authors => setDraft(previous => ({ ...previous, authors }))} onKind={changeKind} onCancel={() => go('references')} onSave={save} copy={copy} />,
    doi: <>{heading(t('Impor dari DOI/PDF', 'Import DOI/PDF'), t('Ambil metadata DOI atau deteksi DOI dari dokumen.', 'Retrieve DOI metadata or detect DOIs from a document.'), <Button onClick={() => { if (doiFromForm) { setDoiFromForm(false); navigate('form') } else edit() }}>{doiFromForm ? t('Kembali ke Formulir', 'Back to Form') : t('Isi manual', 'Enter manually')}</Button>)}<div className={`${card} max-w-3xl p-5 sm:p-6`}><section className="mb-6 border-b border-line pb-5"><h2 className="font-bold">{t('Deteksi DOI dari dokumen', 'Detect DOIs from a document')}</h2><p className="mt-1 text-sm leading-6 text-muted">{t('Pilih PDF atau gambar saja (maksimal 20 MB). Pemrosesan berlangsung di browser; DOI yang ditemukan dikirim ke Crossref untuk metadata.', 'Choose a PDF or image only (up to 20 MB). Processing runs in your browser; detected DOIs are sent to Crossref for metadata.')}</p><input ref={documentInput} className="sr-only" type="file" accept="application/pdf,image/*,.pdf" onChange={event => { void importDocument(event.target.files?.[0]); event.currentTarget.value = '' }} /><Button disabled={documentState.status === 'reading' || documentState.status === 'searching'} onClick={() => documentInput.current?.click()}><Icon name="file" size={17} />{documentState.status === 'reading' || documentState.status === 'searching' ? t('Memproses dokumen…', 'Processing document…') : t('Unggah PDF atau gambar', 'Upload PDF or image')}</Button>{documentState.status !== 'idle' && <p role={documentState.status === 'error' ? 'alert' : 'status'} className={`mt-3 rounded-lg p-3 text-sm ${documentState.status === 'error' ? 'bg-red-50 text-red-800' : 'bg-indigo-50 text-indigo-950'}`}>{documentState.message}{documentState.status === 'reading' && ocrProgress > 0 ? ` ${ocrProgress}%` : ''}</p>}{documentState.results?.map((item, index) => <article key={`${item.doi}-${index}`} className="mt-3 rounded-xl border border-line p-4"><div className="mb-2">{badges(item.kind)}</div><h3 className="font-bold break-words">{item.title}</h3><p className="mt-1 text-sm leading-6 text-muted">{[item.author, item.year, item.journal || item.publisher, item.doi].filter(Boolean).join(' · ')}</p><Button tone="primary" onClick={() => { setDialog({ kind: 'import', item }); setDocumentState(previous => ({ ...previous, results: previous.results?.filter((_, resultIndex) => resultIndex !== index) })) }}>{t('Tinjau & gunakan', 'Review & use')}</Button></article>)}</section><form onSubmit={lookup}><label className={fieldLabel} htmlFor="doi-search">{t('DOI atau tautan DOI', 'DOI or DOI link')}</label><div className="flex flex-wrap gap-2"><input id="doi-search" className={`${input} min-w-0 flex-1 basis-56`} placeholder="10.1038/nature12373" value={doi} onChange={event => { request.current?.abort(); setDoi(event.target.value); setDoiState({ status: 'idle' }) }} aria-describedby="doi-help" /><Button type="submit" tone="primary" disabled={doiState.status === 'loading'}><Icon name="search" size={17} />{doiState.status === 'loading' ? t('Mengambil metadata…', 'Retrieving metadata…') : t('Impor DOI', 'Import DOI')}</Button></div><p id="doi-help" className="mt-2 text-sm text-muted">{t('Contoh: https://doi.org/10.1038/nature12373', 'Example: https://doi.org/10.1038/nature12373')}</p></form>
      {doiState.status === 'loading' && <div role="status" className="mt-5 grid gap-2"><span className="sr-only">{t('Mengambil metadata', 'Fetching metadata')}</span><div className="h-5 w-2/3 animate-pulse rounded bg-indigo-100" /><div className="h-5 w-1/2 animate-pulse rounded bg-indigo-50" /></div>}
      {doiState.status === 'error' && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{doiState.message}</p>}
      {doiState.result && <article className="mt-5 rounded-xl border border-line p-4"><div className="mb-2">{badges(doiState.result.kind)}</div><h2 className="text-lg font-bold break-words">{doiState.result.title || t('Judul tidak tersedia', 'Title unavailable')}</h2><p className="mt-1 mb-4 text-sm leading-6 text-muted">{[doiState.result.author, doiState.result.year, doiState.result.journal || doiState.result.publisher, doiState.result.doi].filter(Boolean).join(' · ')}</p><Button tone="primary" onClick={() => doiState.result && setDialog({ kind: 'import', item: doiState.result })}>{t('Gunakan metadata', 'Use metadata')}</Button></article>}
    </div></>,
    bibliography: <>{heading(t('Daftar Pustaka', 'Bibliography'), t('Susun dan ekspor daftar pustaka dari koleksi referensi.', 'Build and export a bibliography from your reference collection.'))}<div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]"><section className={`${card} grid gap-4 p-5`}>{account && projectFilter('b-project')}<div><label htmlFor="b-style" className={fieldLabel}>{t('Gaya sitasi', 'Citation style')}</label>{styleSelect('b-style')}</div><div><label htmlFor="b-profile" className={fieldLabel}>{t('Profil daftar pustaka', 'Bibliography profile')}</label>{profileSelect('b-profile')}</div></section><section className={`${card} min-w-0 overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4"><h2 className="font-bold">{t('Pratinjau', 'Preview')}</h2><div className="flex flex-wrap gap-2"><Button disabled={!projectRefs.length} onClick={copyBibliography}><Icon name="copy" size={17} />{t('Salin', 'Copy')}</Button><Button disabled={!projectRefs.length} onClick={downloadDocx}><Icon name="file" size={17} />Word</Button><Button tone="primary" disabled={!projectRefs.length} onClick={download}><Icon name="download" size={17} />PDF</Button></div></div>{projectRefs.length ? <div className="p-5 sm:p-7"><h3 className="mb-4 text-center font-bold">{activeProject?.name ?? t('Daftar Pustaka', 'References')}</h3><div className="space-y-3">{ordered.map(item => <p key={item.id} className={`pl-5 -indent-5 text-sm wrap-anywhere ${currentProfile === 'campus' ? 'leading-8' : 'leading-6'}`}><CitationText item={item} style={currentStyle} index={item.number ?? 1} /></p>)}</div></div> : empty()}</section></div></>,
    citation: <>{heading(t('Kutipan Dalam Teks', 'In-text Citation'), t('Pilih beberapa sumber dan tambahkan nomor halaman.', 'Select multiple sources and add page numbers.'))}{account && <div className="mb-4 max-w-3xl">{projectFilter('citation-project')}</div>}{projectRefs.length ? <div className={`${card} grid max-w-3xl gap-4 p-5 sm:p-6`}><label><span className={fieldLabel}>{t('Cari penulis, tahun, atau judul', 'Search author, year, or title')}</span><input className={input} value={citationSearch} onChange={event => setCitationSearch(event.target.value)} placeholder={t('mis. Sari atau 2024', 'e.g. Sari or 2024')} /></label><div className="max-h-64 divide-y divide-line overflow-auto rounded-lg border border-line">{projectRefs.filter(item => `${item.author} ${item.year} ${item.title}`.toLowerCase().includes(citationSearch.toLowerCase())).map(item => <label key={item.id} className="flex min-h-12 cursor-pointer items-center gap-3 px-3 hover:bg-slate-50"><input type="checkbox" className="size-4 accent-indigo-700" checked={selectedCitations.includes(item.id)} onChange={event => setSelectedCitations(ids => event.target.checked ? [...new Set([...ids, item.id])] : ids.filter(id => id !== item.id))} /><span className="text-sm"><span className="font-semibold">{item.author || item.title}</span><span className="text-muted"> · {item.year} · {item.title}</span></span></label>)}</div><div className="grid gap-4 sm:grid-cols-2"><label><span className={fieldLabel}>{t('Halaman (opsional)', 'Page number (optional)')}</span><input className={input} value={citationPage} onChange={event => setCitationPage(event.target.value)} placeholder="15–18" /></label><div><label htmlFor="mode" className={fieldLabel}>{t('Format kutipan', 'Citation format')}</label><select id="mode" className={input} value={citationMode} onChange={event => setCitationMode(event.target.value as typeof citationMode)}><option value="parenthetical">{t('Dalam kurung', 'Parenthetical')}</option><option value="narrative">{t('Naratif', 'Narrative')}</option></select></div></div><div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-50 p-4"><p className="min-w-0 font-semibold break-words text-indigo-950">{cite || t('Pilih setidaknya satu referensi.', 'Choose at least one reference.')}</p><Button disabled={!cite} onClick={() => copy(cite)}><Icon name="copy" size={17} />{t('Salin Kutipan', 'Copy Citation')}</Button></div></div> : <div className={card}>{empty()}</div>}</>,
    settings: <>{heading(t('Pengaturan', 'Settings'), t('Atur bahasa dan data akun Anda.', 'Manage language and your account data.'))}<div className="grid max-w-3xl gap-4"><section className={`${card} grid gap-4 p-5 sm:p-6`}><h2 className="text-lg font-bold">{t('Preferensi', 'Preferences')}</h2><label><span className={fieldLabel}>{t('Bahasa', 'Language')}</span><select className={input} value={lang} disabled={workspaceBusy} onChange={event => void updatePreference({ lang: event.target.value as 'id' | 'en' })}><option value="id">Bahasa Indonesia</option><option value="en">English</option></select></label></section><section className={`${card} p-5 sm:p-6`}><h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="shield" />{t('Tentang & Privasi', 'About & Privacy')}</h2><p className="mt-2 text-sm leading-6 text-muted">{t('Referensi, proyek, dan preferensi tersimpan di Supabase per akun Google. PDF/gambar diproses di browser; hanya DOI kandidat dikirim ke Crossref. Cadangan Google Drive tetap opsional dan manual. Data lama dari browser hanya dipindahkan setelah Anda mengonfirmasi dan verifikasi berhasil.', 'References, projects, and preferences are stored in Supabase per Google account. PDFs/images are processed in the browser; only candidate DOIs are sent to Crossref. Google Drive backups remain optional and manual. Old browser data is migrated only after your confirmation and successful verification.')}</p></section></div></>,
  }
  if (page !== 'home' && (!authReady || (user && !workspaceReady))) return <div className="grid min-h-screen place-items-center bg-canvas p-5"><div className={`${card} grid max-w-md gap-4 p-6 text-center`}><h1 className="text-2xl font-bold">SitasiKu</h1><p role={workspaceLoadError ? 'alert' : 'status'} className="text-sm text-muted">{workspaceLoadError ? t('Data akun belum bisa dimuat. Periksa koneksi atau konfigurasi database, lalu coba lagi. Data lama tidak dihapus.', 'Account data could not be loaded. Check your connection or database setup, then retry. Older data was not deleted.') : t('Memuat akun dan data Supabase…', 'Loading your account and Supabase data…')}</p>{workspaceLoadError && <Button onClick={() => window.location.reload()}>{t('Coba lagi', 'Retry')}</Button>}<Button onClick={() => go('home')}>{t('Kembali ke Beranda', 'Back to Home')}</Button></div></div>
  if (page !== 'home' && !user) return <div className="grid min-h-screen place-items-center bg-canvas p-5"><div className={`${card} grid max-w-md gap-4 p-6 text-center`}><h1 className="text-2xl font-bold">SitasiKu</h1><p className="text-sm text-muted">{t('Masuk dengan Google untuk mengakses referensi dan proyek yang tersimpan di akun Anda.', 'Sign in with Google to access references and projects stored in your account.')}</p><Button tone="primary" disabled={authBusy} onClick={() => void loginWithGoogle()}><GoogleMark />{t('Masuk dengan Google', 'Sign in with Google')}</Button><Button onClick={() => go('home')}>{t('Kembali ke Beranda', 'Back to Home')}</Button>{toast && <p role="alert" className="text-sm text-red-700">{toast}</p>}</div></div>
  return <>
    <div className="min-h-screen bg-canvas font-sans text-ink print:hidden">
      <input ref={documentInput} className="sr-only" type="file" accept="application/pdf,image/*,.pdf" onChange={event => { void importDocument(event.target.files?.[0]); event.currentTarget.value = '' }} />
      <input ref={importInput} className="sr-only" type="file" accept=".ris,.bib,.bibtex,application/x-research-info-systems,application/x-bibtex,text/plain" onChange={event => { void importReferenceFile(event.target.files?.[0]); event.currentTarget.value = '' }} />
       {page === 'home' ? <div className="bg-white"><header className="border-b border-line"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-3">{brand('home')}<div className="flex flex-wrap gap-2"><Button disabled={!authReady || authBusy} onClick={() => account ? setDemoDialog('account') : void loginWithGoogle()}>{account ? <span className="max-w-40 truncate">{user?.user_metadata.full_name || user?.user_metadata.name || user?.email}</span> : <><GoogleMark />{authBusy ? t('Menghubungkan…', 'Connecting…') : t('Masuk dengan Google', 'Sign in with Google')}</>}</Button><Button onClick={() => go('dashboard')}>{t('Buka Dasbor', 'Open Dashboard')}<Icon name="arrow" size={17} /></Button></div></div></header>
         <main>{toast && <p role="alert" className="mx-auto mt-5 max-w-6xl rounded-lg bg-amber-50 px-5 py-3 text-sm text-amber-950">{toast}</p>}<section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 md:grid-cols-2 md:py-24"><div><span className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold tracking-wider text-indigo-800"><Icon name="spark" size={14} />{t('ALAT SITASI AKADEMIK GRATIS', 'FREE ACADEMIC CITATION TOOL')}</span><h1 className="mt-5 text-4xl leading-[1.06] font-extrabold tracking-[-0.06em] sm:text-6xl">{t('Buat Daftar Pustaka Lebih Mudah dan Cepat', 'Build Your Bibliography Faster and Easier')}</h1><p className="mt-5 max-w-md text-base leading-7 text-muted">{t('Kelola sumber akademik, buat kutipan APA 7 atau IEEE. Referensi dan proyek tersimpan di akun Anda; Google Drive tersedia untuk cadangan manual.', 'Manage academic sources and create APA 7 or IEEE citations. References and projects are saved to your account; Google Drive is available for manual backups.')}</p><div className="mt-6"><Button tone="primary" disabled={!authReady || authBusy} onClick={() => account ? go('dashboard') : void loginWithGoogle()}>{account ? t('Mulai Sekarang', 'Get Started') : t('Mulai Sekarang dengan Google', 'Get Started with Google')}{account && <Icon name="arrow" size={18} />}</Button></div></div>
          <div className="rounded-3xl border border-indigo-100 bg-[#f0edff] p-5 sm:p-8"><div className="mx-auto max-w-[300px]"><BookArt id="home" /></div><div className={`${card} overflow-hidden`}><div className="flex items-center gap-2 border-b border-line p-4 font-bold"><Icon name="library" size={18} />{t('Pratinjau Referensi', 'Reference Preview')}</div>{examples.slice(0, 2).map(item => <div key={item.id} className="flex items-center justify-between gap-2 border-b border-line p-4 text-sm last:border-0"><span className="font-semibold">{item.title}</span>{badges(item.kind)}</div>)}</div></div></section>
           <section className="border-y border-line bg-canvas"><div className="mx-auto max-w-6xl px-5 py-12"><h2 className="mb-5 text-2xl font-bold tracking-tight">{t('Dari sumber ke daftar pustaka', 'From sources to bibliography')}</h2><div className="grid gap-4 md:grid-cols-3">{([{ icon: 'library', title: t('Kelola Referensi', 'Manage References'), words: t('Simpan, cari, dan filter sumber di akun Anda.', 'Save, find, and filter sources in your account.') }, { icon: 'search', title: t('Impor lewat DOI', 'Import by DOI'), words: t('Ambil metadata dari Crossref dan periksa sebelum menyimpan.', 'Retrieve Crossref metadata and review it before saving.') }, { icon: 'quote', title: t('Kutip & Ekspor', 'Cite & Export'), words: t('Buat kutipan APA 7 atau IEEE dan simpan daftar pustaka sebagai PDF.', 'Create APA 7 or IEEE citations and save your bibliography as a PDF.') }] as { icon: IconName; title: string; words: string }[]).map(item => <article key={item.title} className={`${card} p-5`}><span className="grid size-10 place-items-center rounded-xl bg-indigo-100 text-brand"><Icon name={item.icon} /></span><h3 className="mt-3 font-bold">{item.title}</h3><p className="mt-1 text-sm leading-6 text-muted">{item.words}</p></article>)}</div></div></section></main><footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-sm text-muted">{brand('home')}<span>{t('Untuk mahasiswa, dosen, dan peneliti.', 'For students, educators, and researchers.')}</span><a href="/privasi.html" className={`${control} border border-line bg-white text-ink hover:bg-slate-50`}>{t('Privasi', 'Privacy')}</a></footer></div>
      : <div className="relative min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside id="navigation" className={`${mobile ? 'block max-lg:absolute max-lg:inset-x-0 max-lg:top-16 max-lg:z-20 max-lg:border-b max-lg:shadow-xl' : 'hidden'} border-r border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col`}><div className="hidden h-[72px] shrink-0 items-center border-b border-line px-6 lg:flex">{brand('home')}</div>
          <nav aria-label={t('Navigasi utama', 'Main navigation')} className="min-h-0 flex-1 overflow-y-auto px-4 py-5"><div className="grid gap-1"><p className="mb-1 px-3 text-xs font-bold tracking-[0.12em] text-muted">{t('RUANG KERJA', 'WORKSPACE')}</p>{navigation.map(item => { const active = page === item.key; return <div key={item.key}>{item.key === 'bibliography' && <p className="mt-4 mb-2 px-3 text-xs font-bold tracking-[0.12em] text-muted">{t('ALAT SITASI', 'CITATION TOOLS')}</p>}{item.key === 'settings' && <div className="my-4 border-t border-line" />}<a href={`#${item.key}`} onClick={event => { event.preventDefault(); go(item.key) }} aria-current={active ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm ${active ? 'bg-[#eeedff] font-bold text-indigo-800' : 'font-medium text-muted hover:bg-slate-50 hover:text-ink'}`}><Icon name={item.icon} size={18} />{t(...item.label)}</a>{item.key === 'references' && <button onClick={() => setShowAddMenu(value => !value)} aria-expanded={showAddMenu} className="mt-1 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:bg-slate-50"><Icon name="plus" size={18} />{t('Tambah', 'Add')}</button>}{item.key === 'references' && showAddMenu && <div className="mb-2 ml-8 grid"><button className="min-h-10 text-left text-sm text-muted hover:text-brand" onClick={() => go('doi')}>{t('Impor dari DOI', 'Import by DOI')}</button><button className="min-h-10 text-left text-sm text-muted hover:text-brand" onClick={() => documentInput.current?.click()}>{t('Unggah PDF / gambar', 'Upload PDF / image')}</button><button className="min-h-10 text-left text-sm text-muted hover:text-brand" onClick={() => edit()}>{t('Isi manual', 'Enter manually')}</button></div>}</div> })}</div></nav>
          <div className="shrink-0 px-4 pb-2"><a href="#home" onClick={event => { event.preventDefault(); go('home') }} className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted hover:text-brand"><Icon name="external" size={16} />{t('Tentang SitasiKu', 'About SitasiKu')}</a></div>
        </aside>
        <div className="min-w-0"><header className={`flex min-h-[64px] items-center justify-between gap-2 border-b border-line bg-white px-4 sm:px-7 lg:h-[72px] lg:px-8 ${page === 'form' ? 'lg:hidden' : ''}`}><div className="flex min-w-0 items-center gap-2 lg:hidden"><button aria-label={t('Menu navigasi', 'Navigation menu')} aria-expanded={mobile} aria-controls="navigation" onClick={() => setMobile(!mobile)} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-indigo-50"><Icon name={mobile ? 'close' : 'menu'} /></button>{brand('home')}</div><div className="hidden items-center gap-2 text-sm lg:flex"><span className="text-muted">{t('Ruang Kerja', 'Workspace')}</span><Icon name="right" size={14} /><span className="font-semibold">{pageTitle}</span></div><button disabled={!authReady || authBusy} aria-label={account ? t('Buka menu akun Google', 'Open Google account menu') : t('Masuk dengan Google', 'Sign in with Google')} onClick={() => account ? setDemoDialog('account') : void loginWithGoogle()} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-sm font-semibold hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60">{account ? <span className="grid size-6 place-items-center rounded-full bg-indigo-100 text-xs text-indigo-900">{(user?.user_metadata.full_name || user?.user_metadata.name || user?.email || 'G').slice(0, 1).toUpperCase()}</span> : <GoogleMark />}<span className={`hidden md:inline ${account ? 'max-w-52 truncate' : 'whitespace-nowrap'}`}>{account ? (user?.user_metadata.full_name || user?.user_metadata.name || user?.email) : authBusy ? t('Menghubungkan…', 'Connecting…') : t('Masuk dengan Google', 'Sign in with Google')}</span>{!account && <span className="hidden text-sm sm:inline md:hidden">{t('Masuk Google', 'Sign in')}</span>}<Icon name="down" size={14} /></button></header>
          {page === 'form' && <div className="border-b border-line bg-white"><div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6"><div><h1 className="text-2xl font-bold tracking-tight">{pageTitle}</h1><p className="mt-0.5 text-sm leading-5 text-muted">{t('Isi metadata sumber dan lihat pratinjau sitasi secara langsung.', 'Enter source details and preview citations as you type.')}</p></div><Button onClick={openFormLookup}><span className="text-brand"><Icon name="search" size={17} /></span>{t('Isi Otomatis via DOI', 'Autofill by DOI')}</Button></div></div>}
           <main className={`mx-auto w-full max-w-[1200px] px-4 py-6 ${page === 'form' ? 'sm:px-6' : 'sm:px-7 lg:px-8 lg:py-7'}`}>{storageError && <p role="alert" className="mb-4 rounded-lg bg-amber-100 p-3 text-sm text-amber-950">{t('Gagal menyimpan data akun. Periksa koneksi dan coba lagi.', 'Account data could not be saved. Check your connection and retry.')}</p>}{legacyAvailable && <section className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4"><p className="max-w-2xl text-sm text-amber-950">{t('Data lama masih tersimpan di browser ini. Impor secara sadar ke akun Google yang sedang masuk; salinan lama baru dihapus setelah verifikasi.', 'Older data remains in this browser. Import it explicitly into the current Google account; the old copy is removed only after verification.')}</p><Button disabled={workspaceBusy} onClick={() => void importLegacy()}>{t('Impor data lama', 'Import older data')}</Button></section>}
             {(page === 'bibliography' || page === 'citation') && (currentStyle === 'OSCOLA' || currentStyle === 'Bluebook') && <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{t('Panel kutipan menghasilkan catatan kaki pola dasar. Periksa aturan yurisdiksi, pengadilan, dan edisi pedoman sebelum memakai hasil akhir.', 'Citation output uses baseline footnote templates. Verify jurisdiction, court, and style-guide edition before using the final result.')}</p>}
             {(page === 'bibliography' || page === 'citation') && isNumericStyle(currentStyle) && <p className="mb-5 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-950">{t('Nomor mengikuti urutan referensi yang tersimpan, bukan urutan kemunculan dalam naskah. Sesuaikan nomor sebelum mengirim karya.', 'Numbers follow saved reference order, not first appearance in your manuscript. Adjust numbering before submission.')}</p>}{sections[page]}
             {page === 'settings' && <div className="mt-4 grid max-w-3xl gap-4">{drivePanel()}<section className={`${card} p-5 sm:p-6`}><h2 className="text-lg font-bold">{t('Data Akun', 'Account Data')}</h2><p className="mt-2 text-sm text-muted">{t('Ekspor salinan atau hapus referensi akun Anda dari Supabase.', 'Export a copy or delete your account references from Supabase.')}</p><div className="mt-4 flex flex-wrap gap-2"><Button onClick={exportData}><Icon name="download" size={17} />{t('Ekspor JSON', 'Export JSON')}</Button><Button tone="danger" disabled={!refs.length || workspaceBusy} onClick={() => setDemoDialog('clear')}>{t('Hapus Semua Referensi', 'Delete All References')}</Button></div></section></div>}
          </main>
        </div>
      </div>}
      {demoDialog && <Modal title={demoDialog === 'clear' ? t('Hapus semua referensi akun?', 'Delete all account references?') : t('Akun Google', 'Google Account')} close={closeDemo} closeLabel={closeLabel}>
        {demoDialog === 'clear' ? <><p className="text-sm leading-6 text-muted">{t('Referensi di Supabase akan dihapus dari akun ini. Ekspor salinan terlebih dahulu jika perlu.', 'Account references in Supabase will be deleted. Export a copy first if needed.')}</p><div className="mt-5 flex flex-wrap gap-2"><Button onClick={closeDemo}>{t('Batal', 'Cancel')}</Button><Button tone="danger" disabled={workspaceBusy} onClick={() => { void (async () => { if (!await persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), refs: [], projects: projects.map(project => ({ ...project, refIds: [] })) })) return; setSelected(''); closeDemo(); setToast(t('Referensi akun dihapus.', 'Account references deleted.')) })() }}>{t('Hapus Koleksi', 'Delete Collection')}</Button></div></> :
          <><div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-900">{(user?.user_metadata.full_name || user?.user_metadata.name || user?.email || 'G').slice(0, 1).toUpperCase()}</span><div><p className="text-sm font-semibold">{user?.user_metadata.full_name || user?.user_metadata.name || t('Akun Google', 'Google Account')}</p><p className="mt-0.5 text-sm text-muted">{user?.email}</p></div></div><p className="mt-4 text-sm leading-6 text-muted">{t('Login Google memverifikasi identitas Anda. Referensi dan proyek tersimpan di Supabase untuk akun ini.', 'Google sign-in verifies your identity. References and projects are stored in Supabase for this account.')}</p><div className="mt-5 flex flex-wrap gap-2"><Button disabled={authBusy} onClick={() => { closeDemo(); go('settings') }}>{t('Pengaturan', 'Settings')}</Button><Button disabled={authBusy} onClick={() => void logout()}>{authBusy ? t('Keluar…', 'Signing out…') : t('Keluar', 'Sign Out')}</Button></div></>}
      </Modal>}
      {pendingKind && <Modal title={t('Ganti jenis sumber?', 'Change source type?')} close={() => setPendingKind(null)} closeLabel={closeLabel}><p className="text-sm leading-6 text-muted">{t('Detail publikasi khusus jenis sumber saat ini akan dihapus. Judul, penulis, tahun, URL, dan DOI tetap tersimpan di formulir.', 'Publication fields specific to the current source type will be cleared. Title, author, year, URL, and DOI will stay in the form.')}</p><div className="mt-5 flex flex-wrap gap-2"><Button onClick={() => setPendingKind(null)}>{t('Batal', 'Cancel')}</Button><Button tone="primary" onClick={() => { setDraft({ ...draft, ...Object.fromEntries(publicationFields[draft.kind].map(field => [field, ''])), kind: pendingKind }); setPendingKind(null) }}>{t('Ganti Jenis', 'Change Type')}</Button></div></Modal>}
      {dialog && <Modal title={dialog.kind === 'delete' ? t('Hapus referensi?', 'Delete reference?') : dialog.kind === 'import' ? t('Gunakan metadata Crossref?', 'Use Crossref metadata?') : t('Detail Referensi', 'Reference Details')} close={() => setDialog(null)} closeLabel={closeLabel}>
        {dialog.kind === 'actions' ? <><div className="mb-2">{badges(dialog.item.kind)}</div><p className="text-lg font-bold wrap-anywhere">{dialog.item.title}</p><p className="mt-2 text-sm leading-6 text-muted">{[dialog.item.author, dialog.item.year].filter(Boolean).join(' · ')}</p><p className="mt-3 rounded-lg bg-canvas p-3 text-sm leading-6 wrap-anywhere"><CitationText item={dialog.item} style={currentStyle} index={dialog.item.number ?? 1} /></p><div className="mt-5 grid gap-2 sm:grid-cols-2"><Button onClick={() => { const value = currentStyle === 'IEEE' ? `[${dialog.item.number}]` : apaInText(dialog.item, false, t(' dan ', ' and ')); void copy(value); setDialog(null) }}>{t('Salin kutipan', 'Copy citation')}</Button><Button onClick={() => edit(dialog.item)}>{t('Edit', 'Edit')}</Button>{account && <Button onClick={() => { const target = activeProjectId || projects[0]?.id; if (target) { updateProjectReferences(target, dialog.item.id, true); setActiveProjectId(target); setToast(t('Referensi ditambahkan ke proyek.', 'Reference added to project.')) } else setToast(t('Buat proyek terlebih dahulu.', 'Create a project first.')); setDialog(null) }}>{t('Tambah ke proyek', 'Add to project')}</Button>}<Button tone="danger" onClick={() => setDialog({ kind: 'delete', item: dialog.item })}>{t('Hapus', 'Delete')}</Button></div></>
        : <><p className="text-sm leading-6 wrap-anywhere text-muted">{dialog.kind === 'delete' ? t(`“${dialog.item.title}” akan dihapus dari koleksi. Tindakan ini tidak dapat dibatalkan.`, `“${dialog.item.title}” will be removed from the collection. This cannot be undone.`) : doiFromForm && (dirty || draft.id) ? t('Metadata baru akan mengganti isian formulir. Periksa kembali sebelum menyimpan referensi.', 'The new metadata will replace the form values. Review it before saving the reference.') : t('Metadata akan diisikan ke formulir. Periksa kembali sebelum menyimpan referensi.', 'The metadata will fill in the form. Review it before saving the reference.')}</p><div className="mt-5 flex flex-wrap justify-end gap-2"><Button onClick={() => setDialog(null)}>{t('Batal', 'Cancel')}</Button><Button tone={dialog.kind === 'delete' ? 'danger' : 'primary'} disabled={workspaceBusy} onClick={() => { if (dialog.kind === 'delete') { void (async () => { if (!await persistWorkspace({ ...(cloud.current?.data ?? emptyWorkspace()), refs: refs.filter(item => item.id !== dialog.item.id), projects: projects.map(project => setProjectReference(project, dialog.item.id, false)) })) return; setDialog(null); setToast(t('Referensi dihapus.', 'Reference deleted.')) })() } else edit({ ...dialog.item, id: doiFromForm ? draft.id : '', number: doiFromForm ? draft.number : undefined }, true) }}>{dialog.kind === 'delete' ? t('Hapus Referensi', 'Delete Reference') : t('Isi Formulir', 'Fill Form')}</Button></div></>}
      </Modal>}
      {toast && <div role="status" className="fixed right-4 bottom-4 z-30 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl border border-line bg-white py-1 pr-1 pl-4 text-sm font-semibold shadow-lg"><Icon name="info" size={18} /><span>{toast}</span>{toastLogin && <button type="button" className="min-h-10 rounded-lg bg-brand px-3 text-white" onClick={() => void loginWithGoogle()}>{t('Masuk', 'Sign in')}</button>}<IconButton icon="close" label={closeLabel} onClick={() => { setToast(''); setToastLogin(false) }} /></div>}
    </div>
    {printReady && <div className="hidden bg-white p-8 text-black print:block"><h1 className="mb-6 text-center text-xl font-bold">{activeProject?.name ?? t('Daftar Pustaka', 'References')}</h1>{ordered.map(item => <p key={item.id} className={`mb-3 break-inside-avoid pl-6 -indent-6 text-sm wrap-anywhere ${currentProfile === 'campus' ? 'leading-8' : 'leading-6'}`}><CitationText item={item} style={currentStyle} index={item.number ?? 1} /></p>)}</div>}
  </>
}
