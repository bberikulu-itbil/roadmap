import { useState } from 'react'
import { classInterests, type Klass } from '../lib/api'
import type { ClassData } from '../lib/classData'
import { interestGraph } from '../lib/stats'
import { useLoad } from '../lib/useLoad'
import { Card, ErrorBox, Skeleton } from '../components/ui'
import { RIASEC, hollandScore } from '../ktl/lib/holland'
import { MI_KINDS, miScore } from '../ktl/lib/mi'

const HOLLAND_COLOR: Record<string, string> = { R: '#b45309', I: '#2563eb', A: '#db2777', S: '#16a34a', E: '#d97706', C: '#64748b' }
const short = (name: string) => name.split(/\s+/)[1] ?? name

/** Қызығушылық: who shares clubs and contests (a graph), Holland and MI results, and interests teachers noticed. */
export default function Interests({ cls, data }: { cls: Klass; data: ClassData }) {
  const rows = useLoad(() => classInterests(cls.id), [cls.id])
  const [pick, setPick] = useState<string | null>(null)
  if (rows.error) return <ErrorBox text={rows.error} retry={rows.reload} />
  if (!rows.data) return <Skeleton />
  const ids = data.students.map((s) => s.id)
  const name = new Map(data.students.map((s) => [s.id, s.full_name]))
  const g = interestGraph(ids, rows.data.filter((r) => r.source === 'activity' || r.source === 'contest'))
  const holland = new Map(rows.data.filter((r) => r.source === 'test' && r.key === 'holland').map((r) => [r.student_id, hollandScore(r.data as number[]).code]))
  const mi = rows.data.filter((r) => r.source === 'test' && r.key === 'mi').map((r) => miScore(r.data as number[]))
  const miAvg = MI_KINDS.map(([kk], k) => [kk, mi.length ? Math.round(mi.reduce((t, s) => t + s[k], 0) / mi.length) : 0] as const).sort((a, b) => b[1] - a[1])
  const hollandCount = RIASEC.map(([l, kk]) => [l, kk, [...holland.values()].filter((c) => c[0] === l).length] as const).filter((x) => x[2] > 0)
  const seen = new Map<string, string[]>()
  for (const n of data.notes.filter((x) => x.kind === 'interest_seen')) {
    const d = n.details?.direction ?? 'Басқа'
    seen.set(d, [...new Set([...(seen.get(d) ?? []), n.student_id])])
  }

  const R = 220, C = 300, nn = Math.max(ids.length, 1)
  const pos = new Map(ids.map((id, i) => { const a = (i / nn) * 2 * Math.PI - Math.PI / 2; return [id, { x: C + R * Math.cos(a), y: C + R * Math.sin(a), a }] }))
  const near = (a: string, b: string) => !pick || a === pick || b === pick
  const maxW = Math.max(1, ...g.ties.map((t) => t.shared.length))

  return (
    <div className="grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5 items-start">
      <Card className="p-4 grid gap-2">
        <h2 className="text-[17px] font-bold px-1">Ортақ қызығушылық графы <span className="text-muted font-medium">· бірге жүрген үйірме мен жарыс</span></h2>
        <svg viewBox="-80 0 760 600" className="w-full h-auto" role="img" aria-label={`${g.ties.length} байланыс, ${g.groups.length} ортақ үйірме не жарыс. Толығы оң жақта.`}>
          {g.ties.map((t) => {
            const p = pos.get(t.a)!, q = pos.get(t.b)!
            return <line key={t.a + t.b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#16a34a" strokeWidth={1 + 3 * t.shared.length / maxW} opacity={near(t.a, t.b) ? 0.7 : 0.06} />
          })}
          {ids.map((id) => {
            const p = pos.get(id)!, on = pick === id, h = holland.get(id)
            const lx = C + (R + 22) * Math.cos(p.a), ly = C + (R + 22) * Math.sin(p.a)
            return (
              <g key={id} onClick={() => setPick(on ? null : id)} className="cursor-pointer">
                <circle cx={p.x} cy={p.y} r={7 + Math.min(g.count.get(id) ?? 0, 6) * 1.5} fill={h ? HOLLAND_COLOR[h[0]] : '#ffffff'} stroke={on ? '#c9a23c' : '#16264f'} strokeWidth={on ? 4 : 2} />
                <text x={lx} y={ly + 4} textAnchor={Math.abs(Math.cos(p.a)) < 0.2 ? 'middle' : Math.cos(p.a) > 0 ? 'start' : 'end'} fontSize={13} fill="#111a2e">{short(name.get(id) ?? '')}{h ? ` · ${h}` : ''}</text>
              </g>
            )
          })}
        </svg>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted px-1">
          {RIASEC.map(([l, kk]) => <span key={l} className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: HOLLAND_COLOR[l] }} />{l} {kk}</span>)}
          <span>Түйін түсі — Холланд кодының бірінші әрпі; өлшемі — үйірме мен жарыс саны.</span>
        </div>
      </Card>

      <div className="grid gap-4">
        <Card className="p-5 grid gap-1.5">
          <h2 className="text-[15px] font-bold">Ортақ үйірме, жарыс</h2>
          {g.groups.length === 0 && <p className="text-sm text-muted">Бір үйірмеде не жарыста бірге жүрген оқушылар жоқ.</p>}
          {g.groups.slice(0, 8).map((x) => <p key={x.key} className="text-sm"><span className="font-semibold">{x.label}</span> <span className="text-muted">· {x.members.map((m) => short(name.get(m) ?? '')).join(', ')}</span></p>)}
        </Card>
        <Card className="p-5 grid gap-1.5">
          <h2 className="text-[15px] font-bold">Тесттер <span className="text-muted font-medium">· Холланд {holland.size}, көптік интеллект {mi.length}</span></h2>
          {hollandCount.length > 0 && <p className="text-sm">Холланд: {hollandCount.map(([l, kk, n]) => `${kk} (${l}) — ${n}`).join(', ')}</p>}
          {mi.length > 0 && <p className="text-sm">Интеллект, сынып бойынша күшті жақтары: {miAvg.slice(0, 3).map(([kk, v]) => `${kk} ${v}`).join(', ')}</p>}
          {!holland.size && !mi.length && <p className="text-sm text-muted">Тест әлі тапсырылмаған. «Сауалнамалар → Жасау → Холланд / Интеллект».</p>}
        </Card>
        <Card className="p-5 grid gap-1.5">
          <h2 className="text-[15px] font-bold">Мұғалімдер байқаған, 30 күн</h2>
          {seen.size === 0 && <p className="text-sm text-muted">«Жазу → Қызығушылық → Қызығушылық байқалды».</p>}
          {[...seen].map(([d, who]) => <p key={d} className="text-sm"><span className="font-semibold">{d}</span> <span className="text-muted">· {who.map((m) => short(name.get(m) ?? '')).join(', ')}</span></p>)}
        </Card>
      </div>
    </div>
  )
}
