import { useState, type FormEvent } from 'react'
import { errText, ktl, signIn } from '../lib/api'
import { Icon } from '../components/ui'

export default function Login({ note }: { note?: string }) {
  const [iin, setIin] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(note ?? '')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    try { await signIn(iin, pw) } catch (x) { setErr(errText(x)) } finally { setBusy(false) }
  }
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-end gap-4 bg-hero text-on-hero p-12">
        <span className="size-14 rounded-[14px] bg-gold text-on-gold grid place-items-center"><Icon n="map" size={30} /></span>
        <h1 className="text-[40px] leading-[48px] font-semibold max-w-[460px]">Сыныпты басқару, жоспарлау, бақылау</h1>
        <p className="text-[#c9d3ea] max-w-[420px]">RoadMap — сынып жетекшісі мен тәрбиешінің жұмыс үстелі. Деректер Key To Life-пен ортақ.</p>
      </div>
      <div className="grid place-items-center p-6">
        <form onSubmit={submit} className="w-full max-w-[380px] grid gap-4">
          <div className="grid gap-1">
            <h2 className="font-display text-[26px] font-semibold">RoadMap-қа кіру</h2>
            <p className="text-sm text-muted">Key To Life логин-паролімен кіріңіз.</p>
          </div>
          <label className="grid gap-1.5 text-sm font-semibold">ЖСН
            <input value={iin} onChange={(e) => setIin(e.target.value.replace(/\D/g, '').slice(0, 12))} inputMode="numeric" autoComplete="username" required minLength={12}
              className="h-12 rounded-[12px] border border-input bg-surface px-3 text-base font-normal tabular" />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">Құпия сөз
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required
              className="h-12 rounded-[12px] border border-input bg-surface px-3 text-base font-normal" />
          </label>
          {err && <p role="alert" className="text-sm text-danger">{err}</p>}
          <button disabled={busy} className="h-12 rounded-[12px] bg-accent text-on-accent font-semibold disabled:opacity-60">{busy ? 'Кіруде…' : 'Кіру'}</button>
          <a href={ktl('/')} className="text-sm text-center text-accent font-semibold">Key To Life-қа өту</a>
        </form>
      </div>
    </div>
  )
}
