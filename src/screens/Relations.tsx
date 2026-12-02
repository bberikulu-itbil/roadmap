import { useState } from 'react'
import { classStudents, relationsSince, type Klass } from '../lib/api'
import { daysAgo, dayMonth, relationGraph, yearStart, type Tie } from '../lib/stats'
import { useLoad } from '../lib/useLoad'
import { Avatar, Card, ErrorBox, Skeleton } from '../components/ui'

type Period = 'year' | 'month'
const GOOD = '#13733a', BAD = '#c81e1e', MIXED = '#c2410c'
const tone = (t: Tie) => (t.good && t.bad ? MIXED : t.good ? GOOD : BAD)
const short = (name: string) => name.split(/\s+/)[1] ?? name   // «Тегі Аты» → Аты

/** «Араласу картасы»: the class on a circle, a line for every pair a conflict or good-relations note connects. */
export default function Relations({ cls }: { cls: Klass }) {
  const [period, setPeriod] = useState<Period>('year')
  const [pick, setPick] = useState<string | null>(null)
  const data = useLoad(async () => {
    const students = await classStudents(cls.id)
    const since = (period === 'year' ? yearStart() : daysAgo(30)).toISOString()
    return { students, notes: await relationsSince(students.map((s) => s.id), since) }
  }, [cls.id, period])

  if (data.error) return <ErrorBox text={data.error} retry={data.reload} />
  if (!data.data) return <Skeleton />
  const { students, notes } = data.data
  const { ties, lonely } = relationGraph(students.map((s) => s.id), notes)
  const name = new Map(students.map((s) => [s.id, s.full_name]))

  // circle layout: 640×640, names outside the ring
  const R = 230, C = 320, n = Math.max(students.length, 1)
  const pos = new Map(students.map((s, i) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2
    return [s.id, { x: C + R * Math.cos(a), y: C + R * Math.sin(a), a }]
  }))
  const mine = (t: Tie) => !pick || t.a === pick || t.b === pick
  const listed = (pick ? ties.filter(mine) : ties).sort((x, y) => (y.bad + y.good) - (x.bad + x.good))
  const notesOf = pick ? notes.filter((x) => x.student_id === pick || x.with_ids.includes(pick)) : []

  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <div className="grid gap-1 mr-auto">
          <h1 className="text-[28px] leading-[34px] font-semibold">Араласу картасы</h1>
          <p className="text-sm text-muted">Тәртіп ескертпелеріндегі «Конфликт» пен «Жақсы қарым-қатынас» жазбаларынан салынады.</p>
        </div>
        <div role="group" aria-label="Кезең" className="flex gap-1 p-1 rounded-[12px] bg-line/60">
          {([['year', 'Оқу жылы'], ['month', '30 күн']] as [Period, string][]).map(([k, l]) => (
            <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}
              className={`h-9 px-3.5 rounded-[9px] text-sm font-semibold ${period === k ? 'bg-surface text-accent shadow-card' : 'text-muted'}`}>{l}</button>
          ))}
        </div>
        <a href="#/conduct?new=1" className="h-11 px-4 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">+ Жазба қосу</a>
      </header>

      <div className="grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5 items-start">
        <Card className="p-4">
          <svg viewBox="0 0 640 640" className="w-full h-auto" role="img"
            aria-label={`${cls.name}: ${ties.filter((t) => t.good).length} жақсы байланыс, ${ties.filter((t) => t.bad).length} конфликт. Толығы оң жақтағы тізімде.`}>
            <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-line, #e4e7ee)" strokeDasharray="4 6" />
            {ties.map((t) => {
              const p = pos.get(t.a)!, q = pos.get(t.b)!
              return <line key={t.a + t.b} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={tone(t)} strokeLinecap="round"
                strokeWidth={1.5 + Math.min(t.good + t.bad, 5)} strokeDasharray={t.bad && !t.good ? '7 5' : undefined} opacity={mine(t) ? 0.85 : 0.08} />
            })}
            {students.map((s) => {
              const p = pos.get(s.id)!, on = pick === s.id, alone = lonely.includes(s.id)
              const right = Math.cos(p.a) >= 0
              const lx = C + (R + 22) * Math.cos(p.a), ly = C + (R + 22) * Math.sin(p.a)
              return (
                <g key={s.id} onClick={() => setPick(on ? null : s.id)} className="cursor-pointer">
                  <circle cx={p.x} cy={p.y} r={on ? 13 : 9} fill={on ? '#c9a23c' : alone ? '#ffffff' : '#16264f'} stroke="#16264f" strokeWidth={2} />
                  <text x={lx} y={ly + 4} textAnchor={Math.abs(Math.cos(p.a)) < 0.2 ? 'middle' : right ? 'start' : 'end'}
                    fontSize={13} fontWeight={on ? 700 : 500} fill={pick && !on && !ties.some((t) => mine(t) && (t.a === s.id || t.b === s.id)) ? '#8a94a6' : '#111a2e'}>{short(s.full_name)}</text>
                </g>
              )
            })}
          </svg>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted px-2">
            <span className="flex items-center gap-2"><span className="w-6 h-1 rounded-full" style={{ background: GOOD }} />Жақсы қарым-қатынас</span>
            <span className="flex items-center gap-2"><span className="w-6 h-0 border-t-[3px] border-dashed" style={{ borderColor: BAD }} />Конфликт, төбелес</span>
            <span className="flex items-center gap-2"><span className="w-6 h-1 rounded-full" style={{ background: MIXED }} />Екеуі де</span>
            <span className="flex items-center gap-2"><span className="size-3 rounded-full border-2 border-accent bg-surface" />Жақсы байланысы белгіленбеген</span>
          </div>
        </Card>

        <div className="grid gap-5">
          <Card className="p-5 grid gap-2">
            <label className="grid gap-1.5 text-sm font-semibold">Оқушы
              <select value={pick ?? ''} onChange={(e) => setPick(e.target.value || null)} className="h-11 rounded-[12px] border border-input bg-surface px-3 font-normal">
                <option value="">Бүкіл сынып</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </label>
            <h2 className="text-[15px] font-bold mt-2">{pick ? 'Байланыстары' : 'Байланыстар'} <span className="text-muted font-medium">{listed.length}</span></h2>
            {listed.length === 0 && <p className="text-sm text-muted">Әзірге жазба жоқ. «+ Жазба қосу» арқылы конфликтті немесе жақсы қарым-қатынасты белгілеңіз.</p>}
            {listed.slice(0, 12).map((t) => (
              <p key={t.a + t.b} className="text-sm flex items-center gap-2">
                <span className="size-2.5 rounded-full shrink-0" style={{ background: tone(t) }} />
                <span className="flex-1">{name.get(t.a)} — {name.get(t.b)}</span>
                {t.good > 0 && <span className="font-semibold text-success tabular">+{t.good}</span>}
                {t.bad > 0 && <span className="font-semibold text-danger tabular">−{t.bad}</span>}
              </p>
            ))}
          </Card>

          {pick ? (
            <Card className="p-5 grid gap-2">
              <h2 className="text-[15px] font-bold">Жазбалар</h2>
              {notesOf.slice(0, 8).map((x) => (
                <p key={x.id} className="text-sm"><span className="text-muted">{dayMonth(x.happened_at)} · </span>
                  <span className={x.relation === 'friendship' ? 'text-success font-semibold' : 'text-danger font-semibold'}>{x.relation === 'friendship' ? 'Жақсы' : 'Конфликт'}</span> · {x.note}</p>
              ))}
            </Card>
          ) : lonely.length > 0 && ties.length > 0 && (
            <Card className="p-5 grid gap-2">
              <h2 className="text-[15px] font-bold">Жақсы байланысы белгіленбегендер <span className="text-muted font-medium">{lonely.length}</span></h2>
              <p className="text-sm text-muted">Бұл — «оқшау» деген сөз емес: жай ғана жазба жоқ. Назар аударып көріңіз.</p>
              <div className="flex flex-wrap gap-2">{lonely.map((id) => (
                <button key={id} type="button" onClick={() => setPick(id)} className="flex items-center gap-2 h-10 pl-1 pr-3 rounded-full bg-surface-2 text-sm">
                  <Avatar name={name.get(id) ?? '?'} size={30} />{name.get(id)}
                </button>))}</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
