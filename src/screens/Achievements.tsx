import { classInterests, type Klass } from '../lib/api'
import type { ClassData } from '../lib/classData'
import { dayMonth } from '../lib/stats'
import { useLoad } from '../lib/useLoad'
import { Card, ErrorBox, Skeleton } from '../components/ui'

/** Академия: certificates and contests from Key To Life, and achievement notes (olympiad, project…) of the last 30 days. */
export default function Achievements({ cls, data }: { cls: Klass; data: ClassData }) {
  const rows = useLoad(() => classInterests(cls.id), [cls.id])
  if (rows.error) return <ErrorBox text={rows.error} retry={rows.reload} />
  if (!rows.data) return <Skeleton />
  const notes = data.notes.filter((n) => n.kind === 'achievement')
  const table = data.students.map((s) => ({
    s, certs: rows.data!.filter((r) => r.student_id === s.id && r.source === 'cert'),
    contests: rows.data!.filter((r) => r.student_id === s.id && r.source === 'contest'),
    wins: notes.filter((n) => n.student_id === s.id),
  })).filter((r) => r.certs.length || r.contests.length || r.wins.length)
    .sort((a, b) => (b.certs.length + b.wins.length * 2 + b.contests.length) - (a.certs.length + a.wins.length * 2 + a.contests.length))
  return (
    <Card className="p-5 grid gap-3">
      <h2 className="text-[17px] font-bold">Жетістіктер <span className="text-muted font-medium">· сертификат, жарыс, жетістік жазбасы</span></h2>
      {table.length === 0 && <p className="text-sm text-muted">Әзірге жетістік тіркелмеген. «Жазу → Академия → Олимпиада, жоба жетістігі» арқылы қосыңыз.</p>}
      {table.map(({ s, certs, contests, wins }) => (
        <div key={s.id} className="grid gap-1 border-t border-line pt-2">
          <a href={`#/students/${s.id}`} className="font-semibold">{s.full_name}</a>
          {wins.map((n) => <p key={n.id} className="text-sm"><span className="text-success font-semibold">★ </span>{[n.details?.type, n.details?.level, n.details?.place].filter(Boolean).join(' · ')}{n.note ? ` — ${n.note}` : ''} <span className="text-muted">{dayMonth(n.happened_at)}</span></p>)}
          {certs.length > 0 && <p className="text-sm text-muted">Сертификат: {certs.map((c) => c.label).join('; ')}</p>}
          {contests.length > 0 && <p className="text-sm text-muted">Жарыс: {[...new Set(contests.map((c) => c.label))].join('; ')}</p>}
        </div>
      ))}
    </Card>
  )
}
