import { useState } from 'react'
import { sociometry, type Klass, type Student } from '../lib/api'
import { dayMonth, sociogram, type Sociogram } from '../lib/stats'
import { useLoad } from '../lib/useLoad'
import { Card, ErrorBox, Skeleton } from '../components/ui'

const GROUP = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#db2777', '#65a30d', '#b45309']
const short = (name: string) => name.split(/\s+/)[1] ?? name

/** «Анализдер → Социометрия»: the class graph from the «Сыныптастар» survey — leaders, isolated, groups, bridges, signals. */
export default function Sociometry({ cls, students }: { cls: Klass; students: Student[] }) {
  const rows = useLoad(() => sociometry(cls.id), [cls.id])
  const [pick, setPick] = useState<string | null>(null)
  const [surveyId, setSurveyId] = useState<string | null>(null)
  const [showNeg, setShowNeg] = useState(true)
  if (rows.error) return <ErrorBox text={rows.error} retry={rows.reload} />
  if (!rows.data) return <Skeleton />

  const surveys = [...new Map(rows.data.map((r) => [r.survey_id, r])).values()]   // newest first
  if (!surveys.length) return (
    <Card className="p-6 grid gap-3 max-w-[620px]">
      <p className="font-semibold">Әзірге социометрия жүргізілмеген.</p>
      <p className="text-sm text-muted">«Сауалнамалар → Жасау → Дайын үлгі: Социометрия». Оқушылар сыныптастарын таңдайды, нәтижесін тек сен мен тәрбиеші көресің. Тоқсан сайын қайталасаң, өзгерісі де көрінеді.</p>
      <a href="#/surveys/new" className="justify-self-start h-11 px-4 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">Социометрия жасау</a>
    </Card>
  )
  const cur = surveys.find((s) => s.survey_id === surveyId) ?? surveys[0]
  const prev = surveys[surveys.indexOf(cur) + 1]
  const ids = students.map((s) => s.id)
  const graph = (sid: string) => sociogram(ids, cur.questions, rows.data!.filter((r) => r.survey_id === sid && r.respondent).map((r) => ({ respondent: r.respondent!, answers: r.answers ?? [] })))
  const g = graph(cur.survey_id)
  const before: Sociogram | null = prev ? sociogram(ids, prev.questions, rows.data.filter((r) => r.survey_id === prev.survey_id && r.respondent).map((r) => ({ respondent: r.respondent!, answers: r.answers ?? [] }))) : null
  const name = new Map(students.map((s) => [s.id, s.full_name]))
  const delta = (id: string) => { if (!before) return ''; const d = g.nodes.get(id)!.posIn - before.nodes.get(id)!.posIn; return d ? ` (${d > 0 ? '+' : ''}${d})` : '' }
  const helpers = ids.filter((id) => g.nodes.get(id)!.helpIn >= 2).sort((a, b) => g.nodes.get(b)!.helpIn - g.nodes.get(a)!.helpIn).slice(0, 5)

  // circle layout, students of one group side by side
  const order = [...ids].sort((a, b) => (g.nodes.get(a)!.cluster ?? 99) - (g.nodes.get(b)!.cluster ?? 99))
  const R = 230, C = 320, n = Math.max(order.length, 1)
  const pos = new Map(order.map((id, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [id, { x: C + R * Math.cos(a), y: C + R * Math.sin(a), a }] }))
  const near = (a: string, b: string) => !pick || a === pick || b === pick
  const line = (k: string) => k.split('>') as [string, string]

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">Сауалнама
          <select value={cur.survey_id} onChange={(e) => setSurveyId(e.target.value)} className="h-10 rounded-[10px] border border-input bg-surface px-2 font-normal">
            {surveys.map((s) => <option key={s.survey_id} value={s.survey_id}>{dayMonth(s.created_at)} · {s.title}</option>)}
          </select>
        </label>
        <span className="text-sm text-muted">{g.respondents} / {ids.length} оқушы жауап берді{prev ? ` · жақшада: ${dayMonth(prev.created_at)}-пен айырмасы` : ''}</span>
        <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={showNeg} onChange={(e) => setShowNeg(e.target.checked)} className="size-5" />Теріс таңдауларды көрсету</label>
        <a href="#/surveys/new" className="h-10 px-3 rounded-[10px] border border-line bg-surface font-semibold text-sm grid place-items-center">+ Жаңа социометрия</a>
      </div>

      <div className="grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5 items-start">
        <Card className="p-4">
          <svg viewBox="0 0 640 640" className="w-full h-auto" role="img" aria-label={`${g.mutual.length} өзара таңдау, ${g.clusters.length} топ, ${g.neg.size} теріс таңдау. Толығы оң жақта.`}>
            {[...g.pos.keys()].filter((k) => { const [a, b] = line(k); return !(g.pos.has(`${b}>${a}`) && a > b) }).map((k) => {
              const [a, b] = line(k), p = pos.get(a)!, q = pos.get(b)!, both = g.pos.has(`${b}>${a}`)
              return <line key={k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={both ? '#13733a' : '#8a94a6'} strokeWidth={both ? 3 : 1.2} opacity={near(a, b) ? 0.8 : 0.06} />
            })}
            {showNeg && [...g.neg].map((k) => {
              const [a, b] = line(k), p = pos.get(a)!, q = pos.get(b)!
              return <line key={'n' + k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke="#c81e1e" strokeWidth={1.5} strokeDasharray="5 5" opacity={near(a, b) ? 0.75 : 0.05} />
            })}
            {order.map((id) => {
              const nd = g.nodes.get(id)!, p = pos.get(id)!, on = pick === id
              const lx = C + (R + 24) * Math.cos(p.a), ly = C + (R + 24) * Math.sin(p.a)
              return (
                <g key={id} onClick={() => setPick(on ? null : id)} className="cursor-pointer">
                  <circle cx={p.x} cy={p.y} r={7 + Math.min(nd.posIn, 8) * 1.6} fill={nd.cluster === null ? '#ffffff' : GROUP[nd.cluster % GROUP.length]}
                    stroke={on ? '#c9a23c' : '#16264f'} strokeWidth={on ? 4 : 2} opacity={nd.answered ? 1 : 0.55} />
                  <text x={lx} y={ly + 4} textAnchor={Math.abs(Math.cos(p.a)) < 0.2 ? 'middle' : Math.cos(p.a) > 0 ? 'start' : 'end'} fontSize={13} fontWeight={on ? 700 : 500} fill="#111a2e">{short(name.get(id) ?? '')}</text>
                </g>
              )
            })}
          </svg>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted px-2">
            <span className="flex items-center gap-2"><span className="w-6 h-1 rounded-full bg-[#13733a]" />Өзара таңдау</span>
            <span className="flex items-center gap-2"><span className="w-6 h-0.5 bg-[#8a94a6]" />Бір жақты таңдау</span>
            <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-[#c81e1e]" />«Қиынырақ»</span>
            <span>Түйін өлшемі — неше адам таңдады; түсі — топ; бозғылт — жауап бермеген.</span>
          </div>
        </Card>

        <div className="grid gap-4">
          <List title="Көшбасшылар" hint="Көп оқушы таңдаған" ids={g.leaders} name={name} extra={(id) => `${g.nodes.get(id)!.posIn} таңдау${delta(id)}`} onPick={setPick} />
          <List title="Ешкім таңдамаған" hint="Жақсы таңдау алмаған; бұл «оқшау» деген үкім емес" ids={g.isolated} name={name} extra={delta} onPick={setPick} />
          <Card className="p-5 grid gap-2">
            <h2 className="text-[15px] font-bold">Топтар <span className="text-muted font-medium">{g.clusters.length}</span></h2>
            {g.clusters.length === 0 && <p className="text-sm text-muted">Өзара таңдаулардан топ құралмады.</p>}
            {g.clusters.map((c, i) => <p key={i} className="text-sm flex gap-2"><span className="size-3 rounded-full mt-1 shrink-0" style={{ background: GROUP[i % GROUP.length] }} />{c.map((id) => short(name.get(id) ?? '')).join(', ')}</p>)}
            {g.bridges.length > 0 && <p className="text-sm"><span className="font-semibold">Көпірлер:</span> {g.bridges.map((id) => short(name.get(id) ?? '')).join(', ')} — топтарды байланыстырады.</p>}
          </Card>
          <List title="Көмек сұрайтын оқушылар" hint="«Қиын жағдайда кімнен көмек сұрайсың?»" ids={helpers} name={name} extra={(id) => `${g.nodes.get(id)!.helpIn} адам`} onPick={setPick} />
          <Card className="p-5 grid gap-2 border border-warning/30">
            <h2 className="text-[15px] font-bold">Назар аудару сигналдары</h2>
            <p className="text-xs text-muted">Бұл — тексеруге себеп, үкім емес. Оқушымен, тәрбиешімен сөйлесіп, бақылаумен салыстырыңыз.</p>
            {g.signals.length === 0 && <p className="text-sm text-muted">Сигнал жоқ.</p>}
            {g.signals.map((s, i) => (
              <button key={i} type="button" onClick={() => setPick(s.id)} className="text-left text-sm rounded-[10px] bg-warning-soft px-3 py-2"><span className="font-semibold">{name.get(s.id)}</span> — {s.text}</button>
            ))}
          </Card>
        </div>
      </div>
    </div>
  )
}

function List({ title, hint, ids, name, extra, onPick }: { title: string; hint: string; ids: string[]; name: Map<string, string>; extra: (id: string) => string; onPick: (id: string) => void }) {
  return (
    <Card className="p-5 grid gap-1.5">
      <h2 className="text-[15px] font-bold">{title} <span className="text-muted font-medium">{ids.length}</span></h2>
      <p className="text-xs text-muted">{hint}</p>
      {ids.length === 0 ? <p className="text-sm text-muted">—</p> : ids.map((id) => (
        <button key={id} type="button" onClick={() => onPick(id)} className="text-left text-sm flex justify-between gap-2"><span>{name.get(id)}</span><span className="text-muted tabular">{extra(id)}</span></button>
      ))}
    </Card>
  )
}
