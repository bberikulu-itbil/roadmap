import type { AttRow, Conduct, Leave } from './api'

/** Local calendar date as YYYY-MM-DD. */
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const daysAgo = (n: number, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() - n); return d }

const came = (s: AttRow['status']) => s === 'present' || s === 'late'

/** Share of marks where the student came (present or late); null with no marks. */
export function rate(rows: AttRow[]): number | null {
  if (!rows.length) return null
  return Math.round(rows.filter((r) => came(r.status)).length / rows.length * 100)
}

export function ratesByStudent(rows: AttRow[]): Map<string, number | null> {
  const by = new Map<string, AttRow[]>()
  for (const r of rows) by.set(r.student_id, [...(by.get(r.student_id) ?? []), r])
  return new Map([...by].map(([id, rs]) => [id, rate(rs)]))
}

/** Class attendance per day for the last `days` days; days without marks are left out. */
export function dailySeries(rows: AttRow[], days: number, today = new Date()): { date: string; pct: number }[] {
  const out: { date: string; pct: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const date = iso(daysAgo(i, today))
    const pct = rate(rows.filter((r) => r.session_date === date))
    if (pct !== null) out.push({ date, pct })
  }
  return out
}

/** Days in a row, counting back from the latest marked day, on which the student only had «absent» marks. */
export function absentStreak(rows: AttRow[], student: string): number {
  const byDay = new Map<string, AttRow['status'][]>()
  for (const r of rows) if (r.student_id === student) byDay.set(r.session_date, [...(byDay.get(r.session_date) ?? []), r.status])
  let n = 0
  for (const day of [...byDay.keys()].sort().reverse()) {
    if (byDay.get(day)!.every((s) => s === 'absent')) n++
    else break
  }
  return n
}

export type Attention = { student_id: string; kind: 'absent' | 'conduct'; count: number }
/** Who needs a look: 2+ absent days in a row, or 2+ conduct notes in the last 7 days. */
export function attention(ids: string[], att: AttRow[], notes: Conduct[], now = new Date()): Attention[] {
  const weekAgo = daysAgo(7, now).getTime()
  const out: Attention[] = []
  for (const id of ids) {
    const streak = absentStreak(att, id)
    if (streak >= 2) out.push({ student_id: id, kind: 'absent', count: streak })
    const week = notes.filter((n) => n.student_id === id && new Date(n.happened_at).getTime() >= weekAgo).length
    if (week >= 2) out.push({ student_id: id, kind: 'conduct', count: week })
  }
  return out.sort((a, b) => (a.kind === b.kind ? b.count - a.count : a.kind === 'absent' ? -1 : 1))
}

export const isPending = (l: Leave) => l.status.startsWith('pending')
export const isOutNow = (l: Leave, now = Date.now()) => l.status === 'approved' && new Date(l.starts_at).getTime() <= now && new Date(l.ends_at).getTime() > now

/** Conduct notes in the last 7 days and in the 7 days before. */
export function weekNotes(notes: Conduct[], now = new Date()) {
  const t = now.getTime(), w = 7 * 864e5
  const age = (n: Conduct) => t - new Date(n.happened_at).getTime()
  return { week: notes.filter((n) => age(n) < w).length, before: notes.filter((n) => age(n) >= w && age(n) < 2 * w).length }
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
export const hm = (s: string) => new Date(s).toTimeString().slice(0, 5)
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан']
const DAYS = ['Жексенбі', 'Дүйсенбі', 'Сейсенбі', 'Сәрсенбі', 'Бейсенбі', 'Жұма', 'Сенбі']
export const dayMonth = (s: string | Date) => { const d = new Date(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const longToday = (d = new Date()) => `${DAYS[d.getDay()]}, ${dayMonth(d)}`

export const CONDUCT_LABEL: Record<string, string> = {
  late: 'Кешігу', skip: 'Сабақ қалдыру', phone: 'Телефон', uniform: 'Мектеп формасы',
  behavior: 'Жүріс-тұрыс', dorm: 'Жатақхана', damage: 'Мүлікке зиян', other: 'Басқа',
}

/* ---------- Араласу картасы: who gets on with whom, from conflict and good-relations notes ---------- */
export type Tie = { a: string; b: string; good: number; bad: number }
/** One tie per pair of class students; a note links its student with everyone in `with_ids`. Pairs with an outsider are left out. */
export function relationGraph(ids: string[], notes: Conduct[]): { ties: Tie[]; lonely: string[] } {
  const inClass = new Set(ids)
  const ties = new Map<string, Tie>()
  for (const n of notes) {
    if (!n.relation) continue
    const people = [n.student_id, ...n.with_ids].filter((x, i, all) => inClass.has(x) && all.indexOf(x) === i)
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
      // a group note links everyone in it; one pair is stored once whatever the order
      const [a, b] = [people[i], people[j]].sort()
      const t = ties.get(a + b) ?? { a, b, good: 0, bad: 0 }
      if (n.relation === 'friendship') t.good++; else t.bad++
      ties.set(a + b, t)
    }
  }
  const friends = new Set([...ties.values()].filter((t) => t.good > 0).flatMap((t) => [t.a, t.b]))
  return { ties: [...ties.values()], lonely: ids.filter((id) => !friends.has(id)) }
}

/** The school year's first day (1 September) for a date. */
export const yearStart = (d = new Date()) => new Date(d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1, 8, 1)
