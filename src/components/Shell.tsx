import { useState, type ReactNode } from 'react'
import { ktl, type Klass, type Me } from '../lib/api'
import { MENU, PHONE_TABS } from '../lib/menu'
import { Avatar, Icon } from './ui'

const Logo = () => (
  <span className="size-9 rounded-[10px] bg-gold text-on-gold grid place-items-center"><Icon n="map" size={20} /></span>
)

/** Desktop: navy side menu. Phone: top bar + five buttons at the bottom. */
export function Shell({ me, path, classes, cls, onClass, onSignOut, children }: {
  me: Me; path: string; classes: Klass[]; cls: Klass; onClass: (id: string) => void; onSignOut: () => void; children: ReactNode
}) {
  const [more, setMore] = useState(false)
  const active = (p: string) => (p === '/' ? path === '/' : path.startsWith(p))
  const role = cls.teacher_id === me.id ? 'Сынып жетекшісі' : cls.tutor_id === me.id ? 'Тәрбиеші' : 'Бақылаушы'
  const picker = classes.length > 1 && (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">Сынып</span>
      <select value={cls.id} onChange={(e) => onClass(e.target.value)} className="h-11 rounded-[12px] border border-line bg-surface px-3 font-semibold text-accent">
        {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </label>
  )

  return (
    <div className="min-h-screen lg:flex">
      <nav aria-label="RoadMap мәзірі" className="hidden lg:flex w-[248px] shrink-0 flex-col gap-1 bg-hero text-[#dfe5f3] px-4 py-6 sticky top-0 h-screen overflow-y-auto">
        <div className="flex items-center gap-2.5 px-2 pb-5 text-white"><Logo /><span className="font-display text-[19px] font-semibold">RoadMap</span></div>
        {MENU.map((m, i) => (<div key={m.path} className="contents">
          {m.group !== MENU[i - 1]?.group && <p className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[#8b9bc4]">{m.group}</p>}
          <a href={`#${m.path}`} aria-current={active(m.path) ? 'page' : undefined}
            className={`flex items-center gap-3 min-h-11 px-3 rounded-[10px] text-[15px] ${active(m.path) ? 'bg-white text-accent font-bold' : 'hover:bg-white/10'}`}>
            <Icon n={m.icon} size={19} className={active(m.path) ? 'text-gold' : 'text-[#8b9bc4]'} />{m.label}
          </a>
        </div>))}
        <div className="mt-auto pt-6 grid gap-2">
          <a href={ktl('/')} className="flex items-center gap-2 text-sm text-[#c9d3ea] px-3 py-2.5 rounded-[10px] border border-[#2c3d6b] hover:bg-white/10">← Key To Life-қа оралу</a>
          <div className="flex items-center gap-2.5 px-2 py-2">
            <Avatar name={me.full_name} photo={me.photo} size={34} />
            <span className="text-[13px] leading-tight min-w-0 flex-1"><span className="block truncate text-white">{me.full_name}</span><span className="text-[#c9d3ea]">{role}</span></span>
            <button type="button" onClick={onSignOut} aria-label="Шығу" className="size-11 grid place-items-center rounded-[10px] hover:bg-white/10"><Icon n="out" size={18} /></button>
          </div>
        </div>
      </nav>

      <div className="flex-1 min-w-0 pb-24 lg:pb-0">
        <div className="lg:hidden flex items-center gap-2 px-4 pt-4"><Logo /><span className="font-display font-semibold text-[17px] mr-auto">RoadMap</span>{picker}</div>
        <main className="px-4 py-5 lg:px-8 lg:py-6 max-w-[1280px]">
          <div className="hidden lg:flex justify-end mb-2 empty:hidden">{picker}</div>
          {children}
        </main>
      </div>

      <nav aria-label="Негізгі мәзір" className="lg:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)] z-20">
        {MENU.filter((m) => PHONE_TABS.includes(m.path)).map((m) => (
          <a key={m.path} href={`#${m.path}`} aria-current={active(m.path) ? 'page' : undefined}
            className={`h-16 flex flex-col items-center justify-center gap-1 text-[11px] ${active(m.path) ? 'text-accent font-bold' : 'text-muted'}`}>
            <Icon n={m.icon} size={22} />{m.short ?? m.label}
          </a>
        ))}
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="h-16 flex flex-col items-center justify-center gap-1 text-[11px] text-muted"><Icon n="more" size={22} />Тағы</button>
      </nav>
      {more && (
        <div className="lg:hidden fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 bg-surface rounded-[16px] shadow-pop p-2 grid">
          {MENU.filter((m) => !PHONE_TABS.includes(m.path)).map((m) => (
            <a key={m.path} href={`#${m.path}`} onClick={() => setMore(false)} className="flex items-center gap-3 min-h-12 px-3 rounded-[10px] hover:bg-surface-2"><Icon n={m.icon} />{m.label}</a>
          ))}
          <a href={ktl('/')} className="flex items-center gap-3 min-h-12 px-3 rounded-[10px] text-accent">← Key To Life</a>
          <button type="button" onClick={onSignOut} className="flex items-center gap-3 min-h-12 px-3 rounded-[10px] text-danger"><Icon n="out" />Шығу</button>
        </div>
      )}
    </div>
  )
}
