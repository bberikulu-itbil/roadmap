import { useMemo, useState } from 'react'
import type { Klass } from '../lib/api'
import type { ClassData } from '../lib/classData'
import { absentStreak, dayMonth, hm, isOutNow, ratesByStudent } from '../lib/stats'
import { kindOf } from '../ktl/lib/conductAreas'
import { Avatar, Card, Icon } from '../components/ui'
import { errText, listStaff, openDirect, uploadStudentPhoto, type Student as KtlStudent } from '../ktl/lib/api'
import { useMe } from '../ktl/App'
import { Sheet, toast, useLoad } from '../ktl/components/ui'
import { ResetPassword } from '../ktl/components/Credentials'
import { ClassStaff, EditStudent, RemoveStudent } from '../ktl/screens/MyClass'
import { CouncilFor } from '../ktl/screens/Council'
import { ktl } from '../lib/api'

type Filter = 'all' | 'look' | 'out'

/** «Оқушылар»: the class list, a student's card, and managing the class (merged with «Менің сыныбым»). */
export default function Students({ cls, data, selected, reload }: { cls: Klass; data: ClassData; selected?: string; reload: () => void }) {
  const { me } = useMe()
  const deputy = me.role === 'deputy' || me.role === 'admin'
  const [staffOpen, setStaffOpen] = useState(false)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const rates = useMemo(() => ratesByStudent(data.att), [data.att])
  const rows = useMemo(() => data.students.map((s) => {
    const notes = data.notes.filter((n) => n.student_id === s.id && !n.positive)  // the count is of problem notes
    return { ...s, rate: rates.get(s.id) ?? null, notes: notes.length, streak: absentStreak(data.att, s.id),
      out: data.leaves.some((l) => l.student_id === s.id && isOutNow(l)) }
  }), [data, rates])
  const look = (r: (typeof rows)[number]) => r.streak >= 2 || r.notes >= 2 || (r.rate !== null && r.rate < 85)
  const shown = rows.filter((r) => r.full_name.toLowerCase().includes(q.trim().toLowerCase()))
    .filter((r) => filter === 'all' || (filter === 'look' ? look(r) : r.out))
  const open = rows.find((r) => r.id === selected) ?? null

  const chip = (k: Filter, label: string, n: number) => (
    <button type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
      className={`h-9 px-3.5 rounded-full text-sm font-semibold border ${filter === k ? 'bg-accent text-on-accent border-accent' : 'bg-surface border-line'}`}>{label} · {n}</button>
  )

  return (
    <div className="grid gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-[28px] leading-[34px] font-semibold mr-auto">Оқушылар <span className="text-muted text-xl">{data.students.length}</span></h1>
        <label className="flex items-center gap-2 h-11 px-3.5 rounded-[12px] border border-line bg-surface text-muted min-w-[240px] flex-1 sm:flex-none">
          <Icon n="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Оқушыны іздеу" aria-label="Оқушыны іздеу" className="flex-1 bg-transparent outline-none text-fg" />
        </label>
        {deputy && <button type="button" onClick={() => setStaffOpen(true)} className="h-11 px-4 rounded-[12px] border border-line bg-surface font-semibold">Мұғалімдер</button>}
        {(deputy || cls.teacher_id === me.id) && <a href="#/adduser" className="h-11 px-4 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">+ Оқушы қосу</a>}
      </header>
      <div className="flex flex-wrap gap-2">{chip('all', 'Барлығы', rows.length)}{chip('look', 'Назар аудар', rows.filter(look).length)}{chip('out', 'Сыртта', rows.filter((r) => r.out).length)}</div>

      <div className="grid xl:grid-cols-[3fr_2fr] gap-5 items-start">
        <Card className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead><tr className="text-left text-[13px] text-muted">
              <th className="font-semibold px-3 py-2.5">Аты-жөні</th><th className="font-semibold px-3">Қатысу, 4 апта</th><th className="font-semibold px-3">Ескертпе, 30 күн</th><th className="font-semibold px-3">Күйі</th>
            </tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className={`border-t border-line ${r.id === selected ? 'bg-gold-soft' : 'hover:bg-surface-2'}`}>
                  <td className="px-3 h-[52px]"><a href={`#/students/${r.id}`} aria-current={r.id === selected ? 'true' : undefined} className="flex items-center gap-2.5 font-semibold whitespace-nowrap"><Avatar name={r.full_name} photo={r.photo} size={32} />{r.full_name}</a></td>
                  <td className="px-3 whitespace-nowrap">{r.rate === null ? <span className="text-muted">—</span> : (
                    <span className="inline-flex items-center gap-2 tabular"><span className="w-16 h-1.5 rounded-full bg-line overflow-hidden"><span className={`block h-full ${r.rate < 85 ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${r.rate}%` }} /></span>{r.rate}%</span>)}</td>
                  <td className={`px-3 font-semibold tabular ${r.notes >= 2 ? 'text-danger' : r.notes ? 'text-warning' : 'text-muted'}`}>{r.notes}</td>
                  <td className="px-3 whitespace-nowrap">
                    {r.out && <span className="text-[13px] font-semibold px-2.5 py-1 rounded-full bg-late-soft text-late">Сыртта</span>}
                    {r.streak >= 2 && <span className="text-[13px] font-semibold px-2.5 py-1 rounded-full bg-danger-soft text-danger">{r.streak} күн келмеді</span>}
                  </td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-muted">Ешкім табылмады</td></tr>}
            </tbody>
          </table>
        </Card>

        {open ? <StudentCard key={open.id} s={open} cls={cls} data={data} reload={reload} /> : (
          <Card className="p-6 text-center text-muted hidden xl:block">Карточкасын ашу үшін оқушыны таңдаңыз</Card>
        )}
      </div>
      {staffOpen && <StaffSheet cls={cls} onClose={() => setStaffOpen(false)} />}
    </div>
  )
}

/** Deputies: who teaches and who is the tutor of this class. */
function StaffSheet({ cls, onClose }: { cls: Klass; onClose: () => void }) {
  const staff = useLoad(listStaff, [])
  return (
    <Sheet title={`${cls.name} сыныбының мұғалімдері`} onClose={onClose}>
      {staff.data ? <ClassStaff classId={cls.id} teacher={cls.teacher_id} tutor={cls.tutor_id} staff={staff.data} onDone={() => { onClose(); location.reload() }} /> : <p className="text-muted">Жүктелуде…</p>}
    </Sheet>
  )
}

type CardTab = 'overview' | 'notes' | 'parents' | 'manage'
const CARD_TABS: [CardTab, string][] = [['overview', 'Шолу'], ['notes', 'Жазбалар'], ['parents', 'Ата-ана'], ['manage', 'Басқару']]

function StudentCard({ s, cls, data, reload }: { s: { id: string; full_name: string; photo: string | null; parliament: boolean; rate: number | null; notes: number }; cls: Klass; data: ClassData; reload: () => void }) {
  const { me } = useMe()
  const deputy = me.role === 'deputy' || me.role === 'admin'
  const mine = deputy || cls.teacher_id === me.id || cls.tutor_id === me.id
  const [tab, setTab] = useState<CardTab>('overview')
  const [uploading, setUploading] = useState(false)
  const upload = async (f: File) => {
    setUploading(true)
    try { await uploadStudentPhoto(s.id, f); toast('Сурет сақталды'); reload() } catch (e) { toast(errText(e)) } finally { setUploading(false) }
  }
  const notes = data.notes.filter((n) => n.student_id === s.id)
  const leaves = data.leaves.filter((l) => l.student_id === s.id)
  const events = [
    ...notes.map((n) => ({ at: n.happened_at, text: `${n.positive ? 'Жақсы' : 'Ескертпе'}: ${kindOf(n.kind)?.label ?? n.kind}${n.note ? ` — ${n.note}` : ''}`, tone: n.positive ? 'text-success' : 'text-warning' })),
    ...leaves.map((l) => ({ at: l.starts_at, text: `Рұқсат: ${l.category || l.reason || 'сыртқа'} · ${hm(l.starts_at)}–${hm(l.ends_at)}${l.status === 'approved' ? '' : l.status === 'rejected' ? ' (бас тартылды)' : ' (күтуде)'}`, tone: 'text-late' })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6)
  return (
    <Card className="overflow-hidden xl:sticky xl:top-6">
      <div className="bg-hero text-on-hero p-5 flex items-center gap-3.5">
        <Avatar name={s.full_name} photo={s.photo} size={56} />
        <div className="min-w-0"><p className="font-display text-lg font-semibold truncate">{s.full_name}</p><p className="text-sm text-[#c9d3ea]">{s.parliament ? 'Мектеп парламенті' : 'Оқушы'}</p></div>
        <a href="#/students" aria-label="Жабу" className="ml-auto size-11 grid place-items-center rounded-[10px] hover:bg-white/10 text-xl">×</a>
      </div>
      <div role="tablist" aria-label="Карточка бөлімдері" className="flex gap-1 px-3 pt-2 border-b border-line overflow-x-auto">
        {CARD_TABS.filter(([k]) => k !== 'manage' || mine).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`h-11 px-3 text-sm whitespace-nowrap border-b-2 ${tab === k ? 'border-gold font-bold text-accent' : 'border-transparent text-muted'}`}>{l}</button>
        ))}
        <a href={`#/mentor/${s.id}`} className="h-11 px-3 text-sm whitespace-nowrap grid place-items-center text-muted">Анкета →</a>
      </div>
      {tab === 'notes' && <div className="p-4"><CouncilFor classId={cls.id} student={s.id} tab="notes" /></div>}
      {tab === 'parents' && <div className="p-4"><CouncilFor classId={cls.id} student={s.id} tab="parents" /></div>}
      {tab === 'manage' && (
        <div className="p-5 grid gap-3">
          <label className="h-11 rounded-[12px] border border-line grid place-items-center font-semibold text-sm cursor-pointer">
            {uploading ? 'Жүктелуде…' : s.photo ? 'Суретті ауыстыру' : 'Сурет қосу'}
            <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f) }} />
          </label>
          {/* EditStudent and RemoveStudent read only id and full_name */}
          <EditStudent s={s as unknown as KtlStudent} onSaved={() => reload()} />
          {(deputy || cls.teacher_id === me.id) && <ResetPassword userId={s.id} />}
          <button type="button" onClick={async () => { try { location.href = ktl(`/c/${await openDirect(s.id)}`) } catch (e) { toast(errText(e)) } }}
            className="h-11 rounded-[12px] bg-accent text-on-accent font-semibold">Жеке хат жазу ↗</button>
          {me.role === 'admin' && <RemoveStudent s={s as unknown as KtlStudent} onDone={() => { location.hash = '#/students'; reload() }} />}
        </div>
      )}
      {tab === 'overview' && <div className="p-5 grid gap-4">
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-[12px] bg-surface-2 p-3"><p className="text-xs text-muted">Қатысу, 4 апта</p><p className="text-xl font-bold tabular">{s.rate === null ? '—' : `${s.rate}%`}</p></div>
          <div className="rounded-[12px] bg-warning-soft p-3"><p className="text-xs text-warning">Ескертпе, 30 күн</p><p className="text-xl font-bold tabular">{s.notes}</p></div>
        </div>
        <div className="grid gap-2">
          <h2 className="text-[15px] font-bold">Соңғы оқиғалар</h2>
          {events.length === 0 && <p className="text-sm text-muted">Соңғы 30 күнде ескертпе мен рұқсат болмады.</p>}
          {events.map((e, i) => <p key={i} className="text-sm flex gap-2.5"><span className="text-muted w-20 shrink-0">{dayMonth(e.at)}</span><span className={e.tone}>●</span><span>{e.text}</span></p>)}
        </div>
        <div className="grid gap-2">
          <a href="#/conduct?new=1" className="h-11 rounded-[12px] border border-line grid place-items-center font-semibold text-sm">Ескертпе жазу</a>
        </div>
      </div>}
    </Card>
  )
}
