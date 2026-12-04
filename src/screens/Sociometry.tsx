import { useMemo, useState } from 'react'
import { sociometry, type Klass, type Student } from '../lib/api'
import { RINGS, dayMonth, forceLayout, shortNames, sociogram, statusLevel, targetLayout, type PeerQ, type Sociogram } from '../lib/stats'
import { useLoad } from '../lib/useLoad'
import { Card, ErrorBox, Skeleton } from '../components/ui'
import PeopleGraph, { type GEdge } from '../components/PeopleGraph'

const GROUP = ['#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2', '#db2777', '#65a30d', '#b45309']
type View = 'status' | 'groups' | 'hard'
const VIEWS: [View, string, string][] = [
  ['status', 'Мәртебе', 'Ортада — көп таңдалғандар, шетте — ешкім таңдамағандар. Жасыл сызық — бірін-бірі таңдағандар.'],
  ['groups', 'Топтар', 'Бірін-бірі таңдағандар қатар тұрады, түсі — топ. Сұр көрсеткі — бір жақты таңдау (кім → кімді).'],
  ['hard', 'Қиындықтар', '«Кіммен жұмыс істеу қиынырақ?» жауаптары: көрсеткі кім → кімді атағанын көрсетеді. Шеңбер үлкен болған сайын, көп аталған.'],
]

/** «Анализдер → Социометрия»: the class graph from the «Сыныптастар» survey — leaders, isolated, groups, bridges, signals. */
export default function Sociometry({ cls, students }: { cls: Klass; students: Student[] }) {
  const rows = useLoad(() => sociometry(cls.id), [cls.id])
  const [pick, setPick] = useState<string | null>(null)
  const [surveyId, setSurveyId] = useState<string | null>(null)
  const [view, setView] = useState<View>('status')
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
  const short = shortNames(students)
  const lab = (id: string) => short.get(id) ?? ''
  const mutualEdges = g.mutual.map(([a, b]): GEdge => ({ a, b, color: '#13733a', width: 2.5 + Math.min(g.pos.get(`${a}>${b}`)! + g.pos.get(`${b}>${a}`)!, 12) / 4 }))
  const oneWay = [...g.pos.keys()].map(line).filter(([a, b]) => !g.pos.has(`${b}>${a}`))
  const edges: GEdge[] = view === 'hard'
    ? [...g.neg].map((k): GEdge => { const [a, b] = line(k); return { a, b, color: '#c81e1e', width: 1.6, dash: '5 4', arrow: true } })
    : [...mutualEdges, ...oneWay.filter(([a, b]) => view === 'groups' || a === pick || b === pick).map(([a, b]): GEdge => ({ a, b, color: '#94a3b8', width: 1.3, arrow: true }))]
  const nodes = ids.map((id) => {
    const nd = g.nodes.get(id)!
    return view === 'hard'
      ? { id, label: lab(id), r: 7 + Math.min(nd.negIn, 8) * 2, fill: nd.negIn ? '#fecaca' : '#ffffff', dim: !nd.answered }
      : { id, label: lab(id), r: 8 + Math.min(nd.posIn, 8) * 1.5, fill: nd.cluster === null ? '#ffffff' : GROUP[nd.cluster % GROUP.length], dim: !nd.answered }
  })
  const level = new Map(ids.map((id) => [id, statusLevel(g, id)]))
  const order = [...ids].sort((a, b) => (g.nodes.get(a)!.cluster ?? 99) - (g.nodes.get(b)!.cluster ?? 99))
  const where = view === 'status' ? targetLayout(order, level) : pos
  const silent = ids.filter((id) => !g.nodes.get(id)!.answered)
  const from = (id: string) => [...g.pos.keys()].map(line).filter(([a]) => a === id).map(([, b]) => b)
  const to = (id: string) => [...g.pos.keys()].map(line).filter(([, b]) => b === id).map(([a]) => a)
  const half = g.respondents * 2 >= ids.length
  const noMutual = ids.filter((id) => g.nodes.get(id)!.answered && !g.mutual.some(([a, b]) => a === id || b === id))
  const hardTop = ids.filter((id) => g.nodes.get(id)!.negIn >= 2).sort((a, b) => g.nodes.get(b)!.negIn - g.nodes.get(a)!.negIn)
  const names = (xs: string[]) => xs.map(lab).join(', ') || '—'

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">Сауалнама
          <select value={cur.survey_id} onChange={(e) => setSurveyId(e.target.value)} className="h-10 rounded-[10px] border border-input bg-surface px-2 font-normal">
            {surveys.map((s) => <option key={s.survey_id} value={s.survey_id}>{dayMonth(s.created_at)} · {s.title}</option>)}
          </select>
        </label>
        <span className="text-sm text-muted">{g.respondents} / {ids.length} оқушы жауап берді{prev ? ` · жақшада: ${dayMonth(prev.created_at)}-пен айырмасы` : ''}</span>
        <a href="#/surveys/new" className="ml-auto h-10 px-3 rounded-[10px] border border-line bg-surface font-semibold text-sm grid place-items-center">+ Жаңа социометрия</a>
      </div>

      <Card className="p-5 grid gap-1.5 bg-accent-soft/40">
        <h2 className="text-[15px] font-bold">Қысқаша</h2>
        <ul className="text-sm grid gap-1 list-disc pl-5">
          {!half && <li><span className="font-semibold">{g.respondents} / {ids.length}</span> оқушы жауап берді — жартысынан азы. Қорытынды жасауға ерте: көпшілік жауап бергенше күтіңіз.</li>}
          {g.clusters.map((c, i) => <li key={i}><span className="inline-block size-2.5 rounded-full mr-1.5" style={{ background: GROUP[i % GROUP.length] }} /><span className="font-semibold">{i + 1}-топ</span> ({c.length}): {names(c)} — бірін-бірі таңдайды.</li>)}
          {g.leaders.length > 0 && <li>Ең көп таңдалғандар: {g.leaders.map((id) => `${lab(id)} (${g.nodes.get(id)!.posIn})`).join(', ')}.</li>}
          {g.bridges.length > 0 && <li>Топтарды байланыстыратындар: {names(g.bridges)}.</li>}
          {noMutual.length > 0 && <li>Жауап берген, бірақ ешкіммен өзара таңдауы жоқ: {names(noMutual)}.</li>}
          {half && g.isolated.length > 0 && <li>Ешкім таңдамаған: {names(g.isolated)} — сөйлесіп, бақылап көріңіз (бұл үкім емес).</li>}
          {hardTop.length > 0 && <li className="text-danger">«Қиынырақ» деп жиі аталғандар: {hardTop.map((id) => `${lab(id)} (${g.nodes.get(id)!.negIn})`).join(', ')}.</li>}
        </ul>
      </Card>

      <div role="tablist" aria-label="Көрініс" className="flex gap-1 p-1 rounded-[12px] bg-line/60 justify-self-start">
        {VIEWS.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)}
            className={`h-9 px-3.5 rounded-[9px] text-sm font-semibold ${view === k ? 'bg-surface text-accent shadow-card' : 'text-muted'}`}>{l}</button>
        ))}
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
          <p className="text-sm text-muted px-2 pb-2">{VIEWS.find(([k]) => k === view)![2]} Оқушыны бассаңыз, тек оның байланыстары қалады.</p>
          <PeopleGraph nodes={nodes} edges={edges} pos={where} pick={pick} onPick={setPick} rings={view === 'status' ? RINGS : undefined}
            label={`${g.mutual.length} өзара таңдау, ${g.clusters.length} топ, ${g.neg.size} теріс таңдау. Толығы оң жақта.`} />
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted px-2">
            {view === 'hard' ? <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-[#c81e1e]" />«Қиынырақ» деп атады</span> : <>
              <span className="flex items-center gap-2"><span className="w-6 h-1 rounded-full bg-[#13733a]" />Өзара таңдау</span>
              <span className="flex items-center gap-2"><span className="w-6 h-0.5 bg-[#94a3b8]" />→ Бір жақты таңдау</span></>}
            <span>Бозғылт — әлі жауап бермеген.</span>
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
