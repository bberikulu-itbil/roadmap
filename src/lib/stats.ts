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
    const week = notes.filter((n) => n.student_id === id && !n.positive && new Date(n.happened_at).getTime() >= weekAgo).length
    if (week >= 2) out.push({ student_id: id, kind: 'conduct', count: week })
  }
  return out.sort((a, b) => (a.kind === b.kind ? b.count - a.count : a.kind === 'absent' ? -1 : 1))
}

export const isPending = (l: Leave) => l.status.startsWith('pending')
export const isOutNow = (l: Leave, now = Date.now()) => l.status === 'approved' && new Date(l.starts_at).getTime() <= now && new Date(l.ends_at).getTime() > now

/** Conduct notes in the last 7 days and in the 7 days before. */
export function weekNotes(notes: Conduct[], now = new Date()) {
  const t = now.getTime(), w = 7 * 864e5
  notes = notes.filter((n) => !n.positive)
  const age = (n: Conduct) => t - new Date(n.happened_at).getTime()
  return { week: notes.filter((n) => age(n) < w).length, before: notes.filter((n) => age(n) >= w && age(n) < 2 * w).length }
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
export const hm = (s: string) => new Date(s).toTimeString().slice(0, 5)
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан']
const DAYS = ['Жексенбі', 'Дүйсенбі', 'Сейсенбі', 'Сәрсенбі', 'Бейсенбі', 'Жұма', 'Сенбі']
export const dayMonth = (s: string | Date) => { const d = new Date(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const longToday = (d = new Date()) => `${DAYS[d.getDay()]}, ${dayMonth(d)}`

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

/* ---------- Социометрия: who chose whom in a «Сыныптастар» survey ---------- */
export type PeerQ = { type: string; sign?: 'pos' | 'neg'; scale?: boolean }
export type PeerReply = { respondent: string; answers: unknown[] }
export type PeerNode = { id: string; posIn: number; posScore: number; negIn: number; negOut: number; helpIn: number; answered: boolean; cluster: number | null }
export type Signal = { id: string; kind: 'rejected' | 'quiet' | 'tension'; text: string }
export type Sociogram = {
  nodes: Map<string, PeerNode>; pos: Map<string, number>; neg: Set<string>; mutual: [string, string][]
  leaders: string[]; isolated: string[]; clusters: string[][]; bridges: string[]; signals: Signal[]; respondents: number
}
const edge = (a: string, b: string) => `${a}>${b}`

/** Graph of a class from sociometry answers. A positive pick without a scale is «who do you ask for help». */
export function sociogram(ids: string[], questions: PeerQ[], replies: PeerReply[]): Sociogram {
  const inClass = new Set(ids)
  const nodes = new Map(ids.map((id) => [id, { id, posIn: 0, posScore: 0, negIn: 0, negOut: 0, helpIn: 0, answered: false, cluster: null } as PeerNode]))
  const pos = new Map<string, number>(), neg = new Set<string>(), posFrom = new Map<string, Set<string>>(), negFrom = new Map<string, Set<string>>()
  for (const r of replies) {
    const me = nodes.get(r.respondent)
    if (!me) continue
    me.answered = true
    questions.forEach((q, i) => {
      if (q.type !== 'peers') return
      for (const p of (r.answers[i] ?? []) as { id: string; w: number }[]) {
        if (!inClass.has(p.id) || p.id === r.respondent) continue
        const t = nodes.get(p.id)!
        if (q.sign === 'neg') {
          if (!neg.has(edge(r.respondent, p.id))) { me.negOut++; (negFrom.get(p.id) ?? negFrom.set(p.id, new Set()).get(p.id)!).add(r.respondent) }
          neg.add(edge(r.respondent, p.id))
        } else {
          pos.set(edge(r.respondent, p.id), (pos.get(edge(r.respondent, p.id)) ?? 0) + p.w)
          ;(posFrom.get(p.id) ?? posFrom.set(p.id, new Set()).get(p.id)!).add(r.respondent)
          t.posScore += p.w
          if (!q.scale) t.helpIn++
        }
      }
    })
  }
  for (const n of nodes.values()) { n.posIn = posFrom.get(n.id)?.size ?? 0; n.negIn = negFrom.get(n.id)?.size ?? 0 }

  // mutual positive pairs → groups (connected parts of the mutual graph)
  const mutual: [string, string][] = []
  for (const k of pos.keys()) { const [a, b] = k.split('>'); if (a < b && pos.has(edge(b, a))) mutual.push([a, b]) }
  const clusters: string[][] = []
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id) || !mutual.some(([a, b]) => a === id || b === id)) continue
    const group: string[] = [], stack = [id]
    seen.add(id)
    while (stack.length) {
      const x = stack.pop()!
      group.push(x)
      for (const [a, b] of mutual) { const y = a === x ? b : b === x ? a : null; if (y && !seen.has(y)) { seen.add(y); stack.push(y) } }
    }
    group.forEach((g) => (nodes.get(g)!.cluster = clusters.length))
    clusters.push(group)
  }
  // a bridge joins two or more groups with at least two positive ties (either way) into groups not its own
  const bridges = ids.filter((id) => {
    const own = nodes.get(id)!.cluster, touched = new Set<number>()
    let cross = 0
    for (const k of pos.keys()) {
      const [a, b] = k.split('>'), other = a === id ? b : b === id ? a : null
      const c = other ? nodes.get(other)!.cluster : null
      if (c !== null && c !== own) { touched.add(c); cross++ }
    }
    if (own !== null) touched.add(own)
    return touched.size >= 2 && cross >= 2
  })

  const respondents = [...nodes.values()].filter((n) => n.answered).length
  const ins = [...nodes.values()].map((n) => n.posIn)
  const mean = ins.reduce((s, x) => s + x, 0) / Math.max(ins.length, 1)
  const sd = Math.sqrt(ins.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(ins.length, 1))
  const leaderAt = Math.max(3, Math.ceil(mean + sd))
  const leaders = ids.filter((id) => nodes.get(id)!.posIn >= leaderAt).sort((a, b) => nodes.get(b)!.posIn - nodes.get(a)!.posIn)
  // «no one chose them» only means something once at least half the class has answered
  const isolated = respondents * 2 >= ids.length ? ids.filter((id) => nodes.get(id)!.posIn === 0) : []

  // signals for a closer look — facts, never labels
  const signals: Signal[] = []
  const manyNeg = Math.max(3, Math.ceil(respondents * 0.2))
  for (const id of ids) {
    const n = nodes.get(id)!
    if (n.negIn >= manyNeg) signals.push({ id, kind: 'rejected', text: `${n.negIn} оқушы «бірге жұмыс істеу қиынырақ» деп таңдады` })
    else if (n.negIn >= 2 && n.negOut === 0 && n.posIn <= 1) signals.push({ id, kind: 'quiet', text: `${n.negIn} оқушы «қиынырақ» деп таңдады, өзі ешкімді теріс таңдамады, жақсы таңдауы аз (${n.posIn})` })
    if (leaders.includes(id) && n.negIn >= 2) signals.push({ id, kind: 'tension', text: `Көп таңдалады (${n.posIn}), бірақ ${n.negIn} оқушыға қиын` })
  }
  return { nodes, pos, neg, mutual, leaders, isolated, clusters, bridges, signals, respondents }
}

/* ---------- Қызығушылық: students tied by clubs and contests they share ---------- */
export type Membership = { student_id: string; key: string; label: string }
export function interestGraph(ids: string[], rows: Membership[]) {
  const inClass = new Set(ids)
  const byKey = new Map<string, { key: string; label: string; members: string[] }>()
  for (const r of rows) {
    if (!inClass.has(r.student_id)) continue
    const g = byKey.get(r.key) ?? { key: r.key, label: r.label, members: [] }
    if (!g.members.includes(r.student_id)) g.members.push(r.student_id)
    byKey.set(r.key, g)
  }
  const groups = [...byKey.values()].filter((g) => g.members.length >= 2).sort((a, b) => b.members.length - a.members.length)
  const ties = new Map<string, { a: string; b: string; shared: string[] }>()
  for (const g of groups) for (let i = 0; i < g.members.length; i++) for (let j = i + 1; j < g.members.length; j++) {
    const [a, b] = [g.members[i], g.members[j]].sort()
    const t = ties.get(a + b) ?? { a, b, shared: [] }
    t.shared.push(g.label); ties.set(a + b, t)
  }
  const count = new Map(ids.map((id) => [id, [...byKey.values()].filter((g) => g.members.includes(id)).length]))
  return { groups, ties: [...ties.values()], count }
}

/* ---------- graph layout: people who are tied sit close, the rest spread out ---------- */
export type Point = { x: number; y: number }
/** Force layout (Fruchterman–Reingold) in a size×size box with `pad` kept free for labels. Deterministic: starts from a circle. */
export function forceLayout(ids: string[], links: [string, string, number][], size = 640, pad = 60, iters = 400): Map<string, Point> {
  const n = ids.length, C = size / 2, R = C - pad
  const pos = ids.map((_, i) => { const a = (i / Math.max(n, 1)) * 2 * Math.PI - Math.PI / 2; return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) } })
  const at = new Map(ids.map((id, i) => [id, i]))
  const ls = links.map(([a, b, w]) => [at.get(a), at.get(b), w] as const).filter((l): l is [number, number, number] => l[0] !== undefined && l[1] !== undefined && l[0] !== l[1])
  const k = 0.9 * Math.sqrt((size - 2 * pad) ** 2 / Math.max(n, 1))
  let t = size / 8
  for (let it = 0; it < iters; it++) {
    const d = pos.map(() => ({ x: 0, y: 0 }))
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y
      if (!dx && !dy) { dx = 0.1 * (i - j); dy = 0.1 }
      const dist = Math.max(Math.hypot(dx, dy), 1), f = (k * k) / dist
      d[i].x += (dx / dist) * f; d[i].y += (dy / dist) * f; d[j].x -= (dx / dist) * f; d[j].y -= (dy / dist) * f
    }
    for (const [i, j, w] of ls) {
      const dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y, dist = Math.max(Math.hypot(dx, dy), 1), f = ((dist * dist) / k) * Math.min(w, 3)
      d[i].x -= (dx / dist) * f; d[i].y -= (dy / dist) * f; d[j].x += (dx / dist) * f; d[j].y += (dy / dist) * f
    }
    for (let i = 0; i < n; i++) {
      d[i].x += (C - pos[i].x) * 0.02 * k; d[i].y += (C - pos[i].y) * 0.02 * k   // light pull to the middle keeps loners in view
      const len = Math.max(Math.hypot(d[i].x, d[i].y), 1e-9), step = Math.min(len, t)
      pos[i] = { x: Math.min(size - pad, Math.max(pad, pos[i].x + (d[i].x / len) * step)), y: Math.min(size - pad, Math.max(pad, pos[i].y + (d[i].y / len) * step)) }
    }
    t = Math.max(t * 0.985, 0.5)
  }
  // stretch the picture to fill the box (same scale both ways, so distances keep their meaning)
  const xs = pos.map((p) => p.x), ys = pos.map((p) => p.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const f = (size - 2 * pad) / Math.max(x1 - x0, y1 - y0, 1)
  const ox = C - ((x0 + x1) / 2) * f, oy = C - ((y0 + y1) / 2) * f
  return new Map(ids.map((id, i) => [id, n > 1 ? { x: pos[i].x * f + ox, y: pos[i].y * f + oy } : { x: C, y: C }]))
}

/** First names for graph labels; two students with the same first name get their surname's initial. */
export function shortNames(people: { id: string; full_name: string }[]): Map<string, string> {
  const first = (n: string) => n.split(/\s+/)[1] ?? n
  const count = new Map<string, number>()
  for (const p of people) count.set(first(p.full_name), (count.get(first(p.full_name)) ?? 0) + 1)
  return new Map(people.map((p) => { const f = first(p.full_name); return [p.id, count.get(f)! > 1 ? `${f} ${p.full_name[0]}.` : f] }))
}

/** Sociometric «target»: level 0 in the middle (most chosen) … level 3 on the outer ring. Each ring is spread evenly in `order`. */
export function targetLayout(order: string[], level: Map<string, number>, size = 640): Map<string, Point> {
  const C = size / 2, R = [0, 120, 195, 265]
  const out = new Map<string, Point>()
  for (let l = 0; l < 4; l++) {
    const ring = order.filter((id) => level.get(id) === l)
    const r = l === 0 && ring.length > 1 ? 55 : R[l]
    ring.forEach((id, i) => { const a = (i / ring.length) * 2 * Math.PI - Math.PI / 2 + l * 0.3; out.set(id, { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }) })
  }
  return out
}
export const RINGS = [{ r: 85, label: 'Жұлдыздар' }, { r: 160, label: 'Қалаулылар' }, { r: 230, label: 'Қабылданғандар' }, { r: 300, label: 'Таңдалмағандар' }]

/** Status level for the target: 0 leader, 1 chosen at least as often as average, 2 chosen at least once, 3 not chosen. */
export function statusLevel(g: Sociogram, id: string): number {
  const n = g.nodes.get(id)!, ins = [...g.nodes.values()].map((x) => x.posIn), mean = ins.reduce((s, x) => s + x, 0) / Math.max(ins.length, 1)
  return g.leaders.includes(id) ? 0 : n.posIn > 0 && n.posIn >= mean ? 1 : n.posIn > 0 ? 2 : 3
}
