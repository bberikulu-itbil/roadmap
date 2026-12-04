import { useMemo, useState } from 'react'
import { sociometry, type Klass, type Student } from '../lib/api'
import { dayMonth, forceLayout, sociogram, type PeerQ, type Sociogram } from '../lib/stats'
import { useLoad } from '../lib/useLoad'
import { Card, ErrorBox, Skeleton } from '../components/ui'
import PeopleGraph, { type GEdge } from '../components/PeopleGraph'

const GROUP = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#db2777', '#65a30d', '#b45309']
const short = (name: string) => name.split(/\s+/)[1] ?? name

/** «Анализдер → Социометрия»: the class graph from the «Сыныптастар» survey — leaders, isolated, groups, bridges, signals. */
export default function Sociometry({ cls, students }: { cls: Klass; students: Student[] }) {
  const rows = useLoad(() => sociometry(cls.id), [cls.id])
  const [pick, setPick] = useState<string | null>(null)
  const [surveyId, setSurveyId] = useState<string | null>(null)
  const [showNeg, setShowNeg] = useState(true)
  const [only, setOnly] = useState<number | null>(null)   // one question, or all of them
  const ids = students.map((s) => s.id)
  const surveys = rows.data ? [...new Map(rows.data.map((r) => [r.survey_id, r])).values()] : []   // newest first
  const cur = surveys.find((s) => s.survey_id === surveyId) ?? surveys[0]
  const replies = (sid: string) => (rows.data ?? []).filter((r) => r.survey_id === sid && r.respondent).map((r) => ({ respondent: r.respondent!, answers: r.answers ?? [] }))
  // positions come from all positive questions, so switching the question keeps everyone in place
  const pos = useMemo(() => {
    if (!cur) return new Map()
    const all = sociogram(ids, cur.questions, replies(cur.survey_id))
    return forceLayout(ids, [...all.pos.keys()].map((k) => { const [a, b] = k.split('>'); return [a, b, all.pos.has(`${b}>${a}`) ? 2 : 1] as [string, string, number] }))
  }, [rows.data, cur?.survey_id, ids.join()])   // eslint-disable-line react-hooks/exhaustive-deps
  if (rows.error) return <ErrorBox text={rows.error} retry={rows.reload} />
  if (!rows.data) return <Skeleton />

  if (!cur) return (
    <Card className="p-6 grid gap-3 max-w-[620px]">
      <p className="font-semibold">Әзірге социометрия жүргізілмеген.</p>
      <p className="text-sm text-muted">«Сауалнамалар → Жасау → Дайын үлгі: Социометрия». Оқушылар сыныптастарын таңдайды, нәтижесін тек сен мен тәрбиеші көресің. Тоқсан сайын қайталасаң, өзгерісі де көрінеді.</p>
      <a href="#/surveys/new" className="justify-self-start h-11 px-4 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">Социометрия жасау</a>
    </Card>
  )
  const prev = surveys[surveys.indexOf(cur) + 1]
  const peerQs = cur.questions.map((q, i) => [q, i] as const).filter(([q]) => q.type === 'peers')
  const pickQ = (qs: PeerQ[]) => qs.map((q, i) => (only === null || only === i ? q : { ...q, type: 'skip' }))
  const g = sociogram(ids, pickQ(cur.questions), replies(cur.survey_id))
  const before: Sociogram | null = prev && only === null ? sociogram(ids, prev.questions, replies(prev.survey_id)) : null
  const name = new Map(students.map((s) => [s.id, s.full_name]))
  const delta = (id: string) => { if (!before) return ''; const d = g.nodes.get(id)!.posIn - before.nodes.get(id)!.posIn; return d ? ` (${d > 0 ? '+' : ''}${d})` : '' }
  const helpers = ids.filter((id) => g.nodes.get(id)!.helpIn >= 2).sort((a, b) => g.nodes.get(b)!.helpIn - g.nodes.get(a)!.helpIn).slice(0, 5)

  const line = (k: string) => k.split('>') as [string, string]
  const edges: GEdge[] = [
    ...[...g.pos].filter(([k]) => { const [a, b] = line(k); return !(g.pos.has(`${b}>${a}`) && a > b) }).map(([k, w]): GEdge => {
      const [a, b] = line(k), both = g.pos.has(`${b}>${a}`)
      return both ? { a, b, color: '#13733a', width: 2.5 + Math.min(w + g.pos.get(`${b}>${a}`)!, 12) / 4 } : { a, b, color: '#64748b', width: 1.4, arrow: true }
    }),
    ...(showNeg ? [...g.neg].map((k): GEdge => { const [a, b] = line(k); return { a, b, color: '#c81e1e', width: 1.6, dash: '5 4', arrow: true } }) : []),
  ]
  const nodes = ids.map((id) => {
    const nd = g.nodes.get(id)!
    return { id, label: short(name.get(id) ?? ''), r: 8 + Math.min(nd.posIn, 8) * 1.5, fill: nd.cluster === null ? '#ffffff' : GROUP[nd.cluster % GROUP.length], dim: !nd.answered }
  })
  const silent = ids.filter((id) => !g.nodes.get(id)!.answered)
  const from = (id: string) => [...g.pos.keys()].map(line).filter(([a]) => a === id).map(([, b]) => b)
  const to = (id: string) => [...g.pos.keys()].map(line).filter(([, b]) => b === id).map(([a]) => a)
  const names = (xs: string[]) => xs.map((x) => short(name.get(x) ?? '')).join(', ') || '—'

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

      <div role="group" aria-label="Сұрақ" className="flex flex-wrap gap-1.5">
        {[[null, 'Барлық сұрақ'] as const, ...peerQs.map(([q, i]) => [i, q.q ?? `${i + 1}-сұрақ`] as const)].map(([i, l]) => (
          <button key={String(i)} type="button" aria-pressed={only === i} title={l} onClick={() => setOnly(i)}
            className={`h-9 max-w-[280px] truncate px-3 rounded-full text-sm font-semibold ${only === i ? 'bg-accent text-on-accent' : 'bg-surface-2'}`}>{l}</button>
        ))}
      </div>
      {silent.length > 0 && (
        <p className="text-sm"><span className="font-semibold">Әлі жауап бермегендер ({silent.length}):</span> <span className="text-muted">{names(silent)}</span></p>
      )}

      <div className="grid xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-5 items-start">
        <Card className="p-4">
          <PeopleGraph nodes={nodes} edges={edges} pos={pos} pick={pick} onPick={setPick}
            label={`${g.mutual.length} өзара таңдау, ${g.clusters.length} топ, ${g.neg.size} теріс таңдау. Толығы оң жақта.`} />
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted px-2">
            <span className="flex items-center gap-2"><span className="w-6 h-1 rounded-full bg-[#13733a]" />Өзара таңдау</span>
            <span className="flex items-center gap-2"><span className="w-6 h-0.5 bg-[#64748b]" />→ Бір жақты таңдау (кім → кімді)</span>
            <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-[#c81e1e]" />«Қиынырақ»</span>
            <span>Шеңбер өлшемі — неше адам таңдады; түсі — топ; бозғылт — әлі жауап бермеген. Бірін-бірі таңдағандар қатар тұрады.</span>
          </div>
        </Card>

        <div className="grid gap-4">
          {pick && (
            <Card className="p-5 grid gap-1.5 border border-accent/30">
              <h2 className="text-[15px] font-bold">{name.get(pick)}</h2>
              {!g.nodes.get(pick)!.answered && <p className="text-xs text-muted">Әлі жауап бермеген.</p>}
              <p className="text-sm"><span className="font-semibold">Өзі таңдады:</span> {names(from(pick))}</p>
              <p className="text-sm"><span className="font-semibold">Оны таңдағандар:</span> {names(to(pick))}</p>
              <p className="text-sm"><span className="font-semibold text-success">Өзара:</span> {names(from(pick).filter((x) => to(pick).includes(x)))}</p>
              {g.nodes.get(pick)!.negIn > 0 && <p className="text-sm text-danger">«Қиынырақ» деп {g.nodes.get(pick)!.negIn} оқушы таңдады</p>}
              <button type="button" onClick={() => setPick(null)} className="justify-self-start text-sm text-accent font-semibold mt-1">Бүкіл сынып</button>
            </Card>
          )}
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
