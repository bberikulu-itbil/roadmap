import { useState } from 'react'
import type { Klass } from '../lib/api'
import type { ClassData } from '../lib/classData'
import { CONDUCT_LABEL, dailySeries, dayMonth, ratesByStudent } from '../lib/stats'
import { Card } from '../components/ui'
import Relations from './Relations'
import Sociometry from './Sociometry'

type View = 'attendance' | 'conduct' | 'socio' | 'map'
const VIEWS: [View, string][] = [['attendance', 'Қатысу'], ['conduct', 'Тәртіп'], ['socio', 'Социометрия'], ['map', 'Араласу картасы']]

/** «Анализдер»: the class in numbers — attendance, conduct, sociometry, relations. `view` comes from the address (#/analytics/map). */
export default function Analytics({ cls, data, view }: { cls: Klass; data: ClassData; view?: string }) {
  const [tab, setTab] = useState<View>(VIEWS.some(([k]) => k === view) ? view as View : 'attendance')
  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-[28px] leading-[34px] font-semibold mr-auto">Анализдер · {cls.name}</h1>
        <div role="tablist" aria-label="Анализ түрі" className="flex gap-1 p-1 rounded-[12px] bg-line/60">
          {VIEWS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`h-9 px-3.5 rounded-[9px] text-sm font-semibold whitespace-nowrap ${tab === k ? 'bg-surface text-accent shadow-card' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
      </header>
      {tab === 'attendance' && <Attendance data={data} />}
      {tab === 'conduct' && <Conduct data={data} />}
      {tab === 'socio' && <Sociometry cls={cls} students={data.students} />}
      {tab === 'map' && <Relations cls={cls} />}
    </div>
  )
}

const Bar = ({ pct, tone }: { pct: number; tone: string }) => (
  <span className="flex-1 h-2 rounded-full bg-line overflow-hidden"><span className={`block h-full ${tone}`} style={{ width: `${pct}%` }} /></span>
)

function Attendance({ data }: { data: ClassData }) {
  const rates = ratesByStudent(data.att)
  const series = dailySeries(data.att, 28)
  const rows = data.students.map((s) => ({ s, r: rates.get(s.id) ?? null })).sort((a, b) => (a.r ?? 101) - (b.r ?? 101))
  const avg = series.length ? Math.round(series.reduce((t, d) => t + d.pct, 0) / series.length) : null
  return (
    <div className="grid xl:grid-cols-2 gap-5 items-start">
      <Card className="p-5 grid gap-3">
        <h2 className="text-[17px] font-bold">Сынып бойынша, 4 апта <span className="text-muted font-medium">· орташа {avg === null ? '—' : `${avg}%`}</span></h2>
        {series.length === 0 ? <p className="text-sm text-muted">Бұл апталарда қатысу белгіленбеген.</p> : (
          <div className="grid gap-1.5">{series.map((d) => (
            <p key={d.date} className="flex items-center gap-3 text-sm"><span className="w-24 text-muted">{dayMonth(d.date)}</span><Bar pct={d.pct} tone={d.pct < 85 ? 'bg-danger' : 'bg-accent'} /><span className="w-10 text-right tabular">{d.pct}%</span></p>
          ))}</div>
        )}
      </Card>
      <Card className="p-5 grid gap-3">
        <h2 className="text-[17px] font-bold">Оқушылар бойынша <span className="text-muted font-medium">· төменнен жоғары</span></h2>
        {rows.map(({ s, r }) => (
          <a key={s.id} href={`#/students/${s.id}`} className="flex items-center gap-3 text-sm"><span className="w-44 truncate">{s.full_name}</span>
            {r === null ? <span className="text-muted">белгі жоқ</span> : <><Bar pct={r} tone={r < 85 ? 'bg-danger' : 'bg-accent'} /><span className="w-10 text-right tabular">{r}%</span></>}</a>
        ))}
      </Card>
    </div>
  )
}

function Conduct({ data }: { data: ClassData }) {
  const notes = data.notes
  const by = <K extends string>(key: (n: (typeof notes)[number]) => K) => {
    const m = new Map<K, number>()
    for (const n of notes) m.set(key(n), (m.get(key(n)) ?? 0) + 1)
    return [...m].sort((a, b) => b[1] - a[1])
  }
  const cats = by((n) => n.relation === 'conflict' ? 'conflict' : n.category)
  const kids = by((n) => n.student_id)
  const name = new Map(data.students.map((s) => [s.id, s.full_name]))
  const max = Math.max(1, ...cats.map((c) => c[1]), ...kids.map((k) => k[1]))
  const open = notes.filter((n) => !n.resolved_at).length
  return (
    <div className="grid xl:grid-cols-2 gap-5 items-start">
      <Card className="p-5 grid gap-3">
        <h2 className="text-[17px] font-bold">Санат бойынша, 30 күн <span className="text-muted font-medium">· {notes.length} ескертпе, {open} шешілмеген</span></h2>
        {cats.length === 0 && <p className="text-sm text-muted">Соңғы 30 күнде ескертпе жоқ.</p>}
        {cats.map(([k, n]) => (
          <p key={k} className="flex items-center gap-3 text-sm"><span className="w-40">{k === 'conflict' ? 'Конфликт, төбелес' : CONDUCT_LABEL[k] ?? k}</span><Bar pct={n / max * 100} tone="bg-warning" /><span className="w-8 text-right tabular">{n}</span></p>
        ))}
      </Card>
      <Card className="p-5 grid gap-3">
        <h2 className="text-[17px] font-bold">Оқушылар бойынша</h2>
        {kids.length === 0 && <p className="text-sm text-muted">Ескертпе алған оқушы жоқ.</p>}
        {kids.map(([id, n]) => (
          <a key={id} href={`#/students/${id}`} className="flex items-center gap-3 text-sm"><span className="w-44 truncate">{name.get(id) ?? '—'}</span><Bar pct={n / max * 100} tone={n >= 3 ? 'bg-danger' : 'bg-warning'} /><span className="w-8 text-right tabular">{n}</span></a>
        ))}
      </Card>
    </div>
  )
}
