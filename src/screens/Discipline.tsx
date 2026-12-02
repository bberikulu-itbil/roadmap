import { useState } from 'react'
import type { Klass } from '../lib/api'
import type { ClassData } from '../lib/classData'
import { dailySeries, dayMonth, ratesByStudent } from '../lib/stats'
import { Card } from '../components/ui'
import { AREAS, PARAMS, areaOf, kindOf, type Area } from '../ktl/lib/conductAreas'
import Conduct from '../ktl/screens/Conduct'
import Leaves from '../ktl/screens/Leaves'
import Relations from './Relations'
import Sociometry from './Sociometry'
import Interests from './Interests'
import Achievements from './Achievements'

type Tab = 'all' | Area | 'leaves'
const TABS: [Tab, string][] = [['all', 'Барлығы'], ...AREAS.map((a) => [a.key, a.short] as [Tab, string]), ['leaves', 'Рұқсаттар']]
// old addresses (#/analytics/…, #/map) land on the matching tab
const OLD: Record<string, Tab> = { attendance: 'duty', conduct: 'all', socio: 'social', map: 'social' }

/** «Тәртіп»: everything the class does, by area — notes (good and bad), their parameters, and the area's own analysis:
 *  attendance (duty), achievements (academics), sociometry and the relations map (relations), interests; plus leaves. */
export default function Discipline({ cls, data, view }: { cls: Klass; data: ClassData; view?: string }) {
  const [tab, setTab] = useState<Tab>(TABS.some(([k]) => k === view) ? view as Tab : OLD[view ?? ''] ?? 'all')
  const ids = data.students.map((s) => s.id)
  return (
    <div className="grid gap-5">
      <header className="grid gap-3">
        <h1 className="text-[28px] leading-[34px] font-semibold">Тәртіп · {cls.name}</h1>
        <div role="tablist" aria-label="Санат" className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {TABS.map(([k, l]) => {
            const color = areaOf(k)?.color
            return (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`h-10 px-3.5 rounded-full text-sm font-semibold whitespace-nowrap border flex items-center gap-2 ${tab === k ? 'bg-accent text-on-accent border-accent' : 'bg-surface border-line'}`}>
                {color && <span className="size-2.5 rounded-full" style={{ background: color }} />}{l}
              </button>
            )
          })}
        </div>
      </header>
      {tab === 'all' && <><Overview data={data} onPick={setTab} /><Conduct key="all" embedded students={ids} /></>}
      {tab === 'leaves' && <Leaves />}
      {tab !== 'all' && tab !== 'leaves' && <AreaView key={tab} area={tab} cls={cls} data={data} />}
    </div>
  )
}

const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <span className="flex-1 h-2 rounded-full bg-line overflow-hidden"><span className="block h-full" style={{ width: `${pct}%`, background: color }} /></span>
)

/** «Барлығы»: each area's problem and good notes (30 days), and each student's balance. */
function Overview({ data, onPick }: { data: ClassData; onPick: (a: Area) => void }) {
  const notes = data.notes
  const per = (a: Area, pos: boolean) => notes.filter((n) => n.area === a && n.positive === pos).length
  const bal = data.students.map((s) => ({ s, bad: notes.filter((n) => n.student_id === s.id && !n.positive).length, good: notes.filter((n) => n.student_id === s.id && n.positive).length }))
    .filter((r) => r.bad || r.good).sort((a, b) => (b.bad - b.good) - (a.bad - a.good))
  const max = Math.max(1, ...bal.map((r) => Math.max(r.bad, r.good)))
  return (
    <div className="grid xl:grid-cols-2 gap-5 items-start">
      <Card className="p-5 grid gap-2">
        <h2 className="text-[17px] font-bold">Санаттар, 30 күн</h2>
        {AREAS.map((a) => (
          <button key={a.key} type="button" onClick={() => onPick(a.key)} className="flex items-center gap-3 text-sm text-left rounded-[10px] px-2 py-1.5 hover:bg-surface-2">
            <span className="size-3 rounded-full shrink-0" style={{ background: a.color }} />
            <span className="flex-1">{a.label}</span>
            <span className="text-danger font-semibold tabular w-10 text-right">{per(a.key, false) || ''}</span>
            <span className="text-success font-semibold tabular w-10 text-right">{per(a.key, true) ? `+${per(a.key, true)}` : ''}</span>
          </button>
        ))}
      </Card>
      <Card className="p-5 grid gap-2">
        <h2 className="text-[17px] font-bold">Оқушылар: ескертпе мен жақсы жазба</h2>
        {bal.length === 0 && <p className="text-sm text-muted">Соңғы 30 күнде жазба жоқ.</p>}
        {bal.map(({ s, bad, good }) => (
          <a key={s.id} href={`#/students/${s.id}`} className="grid grid-cols-[11rem_1fr_1fr] items-center gap-3 text-sm">
            <span className="truncate">{s.full_name}</span>
            <span className="flex items-center gap-2"><Bar pct={bad / max * 100} color="#dc2626" /><span className="w-5 tabular text-danger">{bad || ''}</span></span>
            <span className="flex items-center gap-2"><Bar pct={good / max * 100} color="#16a34a" /><span className="w-5 tabular text-success">{good || ''}</span></span>
          </a>
        ))}
      </Card>
    </div>
  )
}

/** One area: its actions, students, parameter breakdown, the area's own analysis, then its notes. */
function AreaView({ area, cls, data }: { area: Area; cls: Klass; data: ClassData }) {
  const a = areaOf(area)!
  const notes = data.notes.filter((n) => n.area === area)
  const name = new Map(data.students.map((s) => [s.id, s.full_name]))
  const count = <T extends string>(xs: T[]) => { const m = new Map<T, number>(); xs.forEach((x) => m.set(x, (m.get(x) ?? 0) + 1)); return [...m].sort((p, q) => q[1] - p[1]) }
  const kinds = count(notes.map((n) => n.kind))
  const kids = count(notes.filter((n) => !n.positive).map((n) => n.student_id)).slice(0, 8)
  const params = [...(PARAMS[area] ?? []), ...(area === 'study' ? PARAMS.achievement : [])]
  const max = Math.max(1, ...kinds.map((k) => k[1]))
  const [social, setSocial] = useState<'socio' | 'map'>('socio')
  return (
    <div className="grid gap-5">
      <p className="text-sm text-muted -mt-2">{a.about} · соңғы 30 күн</p>

      {area === 'duty' && <Attendance data={data} />}
      {area === 'study' && <Achievements cls={cls} data={data} />}
      {area === 'interest' && <Interests cls={cls} data={data} />}
      {area === 'social' && (
        <Card className="p-4 grid gap-4">
          <div role="tablist" aria-label="Граф" className="flex gap-1 p-1 rounded-[12px] bg-line/60 justify-self-start">
            {([['socio', 'Социометрия'], ['map', 'Араласу картасы']] as const).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={social === k} onClick={() => setSocial(k)}
                className={`h-9 px-3.5 rounded-[9px] text-sm font-semibold ${social === k ? 'bg-surface text-accent shadow-card' : 'text-muted'}`}>{l}</button>
            ))}
          </div>
          {social === 'socio' ? <Sociometry cls={cls} students={data.students} /> : <Relations cls={cls} />}
        </Card>
      )}

      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <Card className="p-5 grid gap-2">
          <h2 className="text-[15px] font-bold">Әрекеттер <span className="text-muted font-medium">{notes.length}</span></h2>
          {kinds.length === 0 && <p className="text-sm text-muted">Жазба жоқ.</p>}
          {kinds.map(([k, n]) => (
            <p key={k} className="flex items-center gap-3 text-sm"><span className={`w-40 ${kindOf(k)?.positive ? 'text-success' : ''}`}>{kindOf(k)?.positive ? '+ ' : ''}{kindOf(k)?.label ?? k}</span><Bar pct={n / max * 100} color={kindOf(k)?.positive ? '#16a34a' : a.color} /><span className="w-6 text-right tabular">{n}</span></p>
          ))}
        </Card>
        <Card className="p-5 grid gap-2">
          <h2 className="text-[15px] font-bold">Кімде жиі (ескертпе)</h2>
          {kids.length === 0 && <p className="text-sm text-muted">—</p>}
          {kids.map(([id, n]) => <a key={id} href={`#/students/${id}`} className="flex justify-between text-sm"><span>{name.get(id) ?? '—'}</span><span className="tabular font-semibold">{n}</span></a>)}
        </Card>
        <Card className="p-5 grid gap-3">
          <h2 className="text-[15px] font-bold">Параметрлер</h2>
          {params.map((p) => {
            const vals = count(notes.map((n) => n.details?.[p.key]).filter((v): v is string => !!v))
            return vals.length ? (
              <div key={p.key} className="grid gap-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">{p.label}</p>
                {vals.map(([v, n]) => <p key={v} className="flex justify-between text-sm"><span>{v}</span><span className="tabular">{n}</span></p>)}
              </div>
            ) : null
          })}
          {params.every((p) => !notes.some((n) => n.details?.[p.key])) && <p className="text-sm text-muted">Параметр белгіленген жазба әзірге жоқ.</p>}
        </Card>
      </div>

      <Conduct key={area} embedded area={area} students={data.students.map((s) => s.id)} />
    </div>
  )
}

/** Міндет: attendance by day and by student. */
function Attendance({ data }: { data: ClassData }) {
  const rates = ratesByStudent(data.att)
  const series = dailySeries(data.att, 28)
  const rows = data.students.map((s) => ({ s, r: rates.get(s.id) ?? null })).sort((a, b) => (a.r ?? 101) - (b.r ?? 101))
  const avg = series.length ? Math.round(series.reduce((t, d) => t + d.pct, 0) / series.length) : null
  return (
    <div className="grid xl:grid-cols-2 gap-5 items-start">
      <Card className="p-5 grid gap-3">
        <h2 className="text-[17px] font-bold">Қатысу, 4 апта <span className="text-muted font-medium">· орташа {avg === null ? '—' : `${avg}%`}</span></h2>
        {series.length === 0 ? <p className="text-sm text-muted">Бұл апталарда қатысу белгіленбеген.</p> : (
          <div className="grid gap-1.5">{series.map((d) => (
            <p key={d.date} className="flex items-center gap-3 text-sm"><span className="w-24 text-muted">{dayMonth(d.date)}</span><Bar pct={d.pct} color={d.pct < 85 ? '#dc2626' : '#16264f'} /><span className="w-10 text-right tabular">{d.pct}%</span></p>
          ))}</div>
        )}
      </Card>
      <Card className="p-5 grid gap-3">
        <h2 className="text-[17px] font-bold">Оқушылар бойынша <span className="text-muted font-medium">· төменнен жоғары</span></h2>
        {rows.map(({ s, r }) => (
          <a key={s.id} href={`#/students/${s.id}`} className="flex items-center gap-3 text-sm"><span className="w-44 truncate">{s.full_name}</span>
            {r === null ? <span className="text-muted">белгі жоқ</span> : <><Bar pct={r} color={r < 85 ? '#dc2626' : '#16264f'} /><span className="w-10 text-right tabular">{r}%</span></>}</a>
        ))}
      </Card>
    </div>
  )
}
