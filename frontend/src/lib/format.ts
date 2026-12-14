import type { PersonSummary } from '../../../shared/types.ts'

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

/** Textstück eines Namens; Rufname und Spitzname sind kursiv */
export interface NameSegment {
  text: string
  italic?: boolean
  /** normale statt fetter Schrift, z. B. für „(geb. …)“ */
  light?: boolean
}

export interface NameParts {
  /** Vornamen samt Rufname/Spitzname */
  given: NameSegment[]
  surname: string
  /** „geb. …“, falls der Geburtsname abweicht */
  birth?: string
}

/**
 * Zerlegt den Namen für die Anzeige: „Johann *Georg* Muster (geb. Huber)“.
 * Ist der Rufname einer der Vornamen, wird er dort kursiv; sonst und für
 * Spitznamen wird er kursiv angehängt.
 */
export function nameParts(p: PersonSummary): NameParts {
  if (p.anonymized) return { given: [{ text: 'Lebende Person' }], surname: '' }
  const words = p.firstName.split(/\s+/).filter(Boolean)
  const marked = new Set<number>()
  const extra: string[] = []
  for (const name of [p.callName, p.nickName]) {
    if (!name) continue
    const key = name.toLocaleLowerCase('de')
    const i = words.findIndex(w => w.toLocaleLowerCase('de') === key)
    if (i >= 0) marked.add(i)
    else if (!extra.some(e => e.toLocaleLowerCase('de') === key)) extra.push(name)
  }
  const given: NameSegment[] = [
    ...words.map((text, i) => ({ text, italic: marked.has(i) })),
    ...extra.map(text => ({ text, italic: true })),
  ]
  if (!given.length && !p.lastName) given.push({ text: 'Unbekannt' })
  return { given, surname: p.lastName, birth: p.birthName ? `geb. ${p.birthName}` : undefined }
}

/** Fasst benachbarte Wörter mit gleicher Schrift zusammen (mit Leerzeichen dazwischen) */
export function joinSegments(segments: NameSegment[]): NameSegment[] {
  const out: NameSegment[] = []
  for (const s of segments) {
    const last = out.at(-1)
    if (last && !!last.italic === !!s.italic) last.text += ` ${s.text}`
    else out.push({ text: out.length ? ` ${s.text}` : s.text, italic: s.italic })
  }
  return out
}

/** Kürzt Textstücke auf eine Breite; `measure` misst ein Stück in seiner Schrift */
export function fitSegments(segments: NameSegment[], maxWidth: number, measure: (s: NameSegment) => number): NameSegment[] {
  const out: NameSegment[] = []
  let left = maxWidth
  for (const s of segments) {
    const w = measure(s)
    if (w <= left) {
      out.push(s)
      left -= w
      continue
    }
    const text = truncateText(s.text, left, t => measure({ ...s, text: t }))
    if (text !== '…' || !out.length) out.push({ ...s, text })
    else out[out.length - 1] = { ...out[out.length - 1], text: `${out[out.length - 1].text.trimEnd()}…` }
    break
  }
  return out
}

/** Längster Anfang von `text`, der samt „…“ in `maxWidth` passt */
function truncateText(text: string, maxWidth: number, measure: (s: string) => number): string {
  if (measure(text) <= maxWidth) return text
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (measure(`${text.slice(0, mid).trimEnd()}…`) <= maxWidth) lo = mid
    else hi = mid - 1
  }
  return lo ? `${text.slice(0, lo).trimEnd()}…` : '…'
}

/** Zweite Namenszeile der Kacheln: Nachname, dahinter „(geb. …)“ in normaler Schrift */
export function surnameSegments(n: NameParts): NameSegment[] {
  const out: NameSegment[] = n.surname ? [{ text: n.surname }] : []
  if (n.birth) out.push({ text: `${out.length ? ' ' : ''}(${n.birth})`, light: true })
  return out
}

/** Nachname mit Geburtsname, z. B. „Brandt (geb. Muster)“ */
export function surnameLine(n: NameParts): string {
  return [n.surname, n.birth && `(${n.birth})`].filter(Boolean).join(' ')
}

/** Name als Klartext, z. B. für Seitentitel, Suche und Screenreader */
export function fullName(p: PersonSummary): string {
  if (p.anonymized) return 'Lebende Person'
  const n = nameParts(p)
  return [n.given.map(s => s.text).join(' '), surnameLine(n)].filter(Boolean).join(' ') || 'Unbekannt'
}

function year(date?: string): string | undefined {
  return date?.match(/\d{3,4}/)?.[0]
}

/** Jahr eines formatierten Datums als Zahl, z. B. „um 1850“ → 1850 */
export function yearOf(date?: string): number | undefined {
  const y = year(date)
  return y ? Number(y) : undefined
}

/** Für die Suche: klein, ohne Akzente („Müller“ findet auch „muller“) */
export function normalize(s: string): string {
  return s.toLocaleLowerCase('de').normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

/** Kurzform der Lebensdaten für Karten, z. B. „* 1899 – † 1972“. */
export function lifespan(p: PersonSummary): string {
  const b = year(p.birth?.date)
  const d = year(p.death?.date)
  if (b && d) return `${b} – ${d}`
  if (b) return `* ${b}`
  if (d) return `† ${d}`
  return ''
}

export function initials(p: PersonSummary): string {
  if (p.anonymized) return '?'
  const first = p.callName || p.firstName.split(/\s+/)[0] || ''
  return ((first[0] ?? '') + (p.lastName[0] ?? '')).toUpperCase() || '?'
}
