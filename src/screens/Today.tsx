import { useState } from 'react'
import { decideLeave, errText, ktl, type Klass } from '../lib/api'
import type { ClassData } from '../lib/classData'
import { attention, dailySeries, dayMonth, hm, isOutNow, isPending, longToday, weekNotes } from '../lib/stats'
import { Avatar, Card, Stat } from '../components/ui'

export default function Today({ cls, data, reload }: { cls: Klass; data: ClassData; reload: () => void }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ id: string; text: string; ok: boolean } | null>(null)
  const name = new Map(data.students.map((s) => [s.id, s]))
  const now = Date.now()
  const out = data.leaves.filter((l) => isOutNow(l, now))
  const pending = data.leaves.filter(isPending).sort((a, b) => a.starts_at.localeCompare(b.starts_at))
  const notes = weekNotes(data.notes)
  const series = dailySeries(data.att, 28)
  const look = attention(data.students.map((s) => s.id), data.att, data.notes)
  const delta = notes.week - notes.before

  const decide = async (id: string, yes: boolean) => {
    setBusy(id); setMsg(null)
    try {
      const st = await decideLeave(id, yes)
      setMsg({ id, ok: true, text: st === 'approved' ? 'Рұқсат берілді' : st === 'rejected' ? 'Бас тартылды' : 'Орынбасарға жіберілді' })
      reload()
    } catch (e) { setMsg({ id, ok: false, text: errText(e) }) } finally { setBusy(null) }
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <span className="text-sm text-muted">{longToday()}</span>
        <h1 className="text-[28px] leading-[34px] font-semibold">Бүгін, {cls.name} сыныбы</h1>
      </header>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat label="Оқушылар" value={data.students.length} sub={<span className="text-muted font-medium">{data.students.filter((s) => s.parliament).length} — парламентте</span>} />
        <Stat label="Қазір сыртта" value={out.length} sub={out.length ? <span className="text-late">{out.map((l) => `${name.get(l.student_id)?.full_name} ${hm(l.ends_at)}`).join(', ')}</span> : <span className="text-muted font-medium">барлығы мектепте</span>} />
        <Stat tone="gold" label="Шешім күтуде" value={pending.length} sub={<span className="text-warning">рұқсат сұрауы</span>} />
        <Stat label="Ескертпе, 7 күн" value={notes.week} sub={<span className={delta > 0 ? 'text-danger' : 'text-success'}>{delta > 0 ? `+${delta}` : delta} алдыңғы аптамен</span>} />
      </div>

      <div className="grid xl:grid-cols-[3fr_2fr] gap-6 items-start">
        <div className="grid gap-6">
          <Card className="p-5 grid gap-1">
            <div className="flex items-baseline gap-2 mb-2"><h2 className="text-[17px] font-bold">Рұқсат сұраулары</h2><a href={ktl('/leaves')} className="ml-auto text-sm font-semibold text-accent">Key To Life-та ашу ↗</a></div>
            {pending.length === 0 && <p className="text-sm text-muted py-2">Шешім күтіп тұрған сұрау жоқ.</p>}
            {pending.map((l) => {
              const s = name.get(l.student_id)
              return (
                <div key={l.id} className="flex flex-wrap items-center gap-3 py-3 border-t border-line">
                  <Avatar name={s?.full_name ?? '?'} photo={s?.photo} />
                  <div className="flex-1 min-w-[200px]">
                    <p className="font-semibold">{s?.full_name}</p>
                    <p className="text-sm text-muted">{l.category || (l.kind === 'lesson' ? 'Сабақтан' : 'Сыртқа')} · {dayMonth(l.starts_at)} {hm(l.starts_at)} — {dayMonth(l.ends_at)} {hm(l.ends_at)}{l.status === 'pending_deputy' ? ' · орынбасарда' : ''}</p>
                    {l.reason && <p className="text-sm">{l.reason}</p>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={busy === l.id} onClick={() => decide(l.id, false)} className="h-11 px-4 rounded-[10px] border border-line text-danger font-semibold disabled:opacity-50">Бас тарту</button>
                    <button type="button" disabled={busy === l.id} onClick={() => decide(l.id, true)} className="h-11 px-4 rounded-[10px] bg-accent text-on-accent font-semibold disabled:opacity-50">Рұқсат беру</button>
                  </div>
                  {msg?.id === l.id && <p role="status" className={`w-full text-sm font-semibold ${msg.ok ? 'text-success' : 'text-danger'}`}>{msg.text}</p>}
                </div>
              )
            })}
            {msg && !pending.some((l) => l.id === msg.id) && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-success' : 'text-danger'}`}>{msg.text}</p>}
          </Card>

          <Card className="p-5 grid gap-3">
            <div className="flex items-baseline"><h2 className="text-[17px] font-bold">Қатысу, соңғы 4 апта</h2><span className="ml-auto text-[13px] text-muted">үйірме мен сабақ белгілері, күн бойынша %</span></div>
            {series.length === 0 ? <p className="text-sm text-muted">Бұл апталарда қатысу белгіленбеген.</p> : (
              <>
                <div role="img" aria-label={`Қатысу ${Math.min(...series.map((d) => d.pct))}–${Math.max(...series.map((d) => d.pct))}% аралығында`} className="flex items-end gap-1.5 h-[120px] border-b border-line">
                  {series.map((d, i) => (
                    <span key={d.date} title={`${dayMonth(d.date)}: ${d.pct}%`} className={`flex-1 rounded-t-[4px] ${i === series.length - 1 ? 'bg-gold' : d.pct < 85 ? 'bg-[#f0b4b4]' : 'bg-accent'}`} style={{ height: `${Math.max(4, (d.pct - 40) * 2)}px` }} />
                  ))}
                </div>
                <div className="flex justify-between text-xs text-muted"><span>{dayMonth(series[0].date)}</span><span>{dayMonth(series[series.length - 1].date)}</span></div>
              </>
            )}
          </Card>
        </div>

        <Card className="p-5 grid gap-2.5">
          <h2 className="text-[17px] font-bold">Назар аудар</h2>
          {look.length === 0 && <p className="text-sm text-muted">Бәрі жақсы: қатарынан келмегендер мен апта ішінде 2+ ескертпе алғандар жоқ.</p>}
          {look.map((a) => (
            <a key={a.student_id + a.kind} href={`#/students/${a.student_id}`} className={`flex gap-3 rounded-[12px] px-3 py-2.5 ${a.kind === 'absent' ? 'bg-danger-soft' : 'bg-warning-soft'}`}>
              <span className={`font-bold whitespace-nowrap ${a.kind === 'absent' ? 'text-danger' : 'text-warning'}`}>{a.kind === 'absent' ? `${a.count} күн` : `${a.count} ескертпе`}</span>
              <span className="text-sm">{name.get(a.student_id)?.full_name} — {a.kind === 'absent' ? 'қатарынан келмеді' : 'соңғы 7 күнде'}</span>
            </a>
          ))}
        </Card>
      </div>
    </div>
  )
}
