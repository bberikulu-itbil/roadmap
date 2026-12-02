import type { ReactNode } from 'react'

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <section className={`bg-surface rounded-[16px] shadow-card ${className}`}>{children}</section>

export const Avatar = ({ name, photo, size = 40 }: { name: string; photo?: string | null; size?: number }) => {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
  return photo
    ? <img src={photo} alt="" className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />
    : <span aria-hidden="true" className="rounded-full bg-accent-soft text-accent font-bold grid place-items-center shrink-0" style={{ width: size, height: size, fontSize: size * 0.34 }}>{ini}</span>
}

export const Skeleton = () => <div className="grid gap-4" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="h-28 rounded-[16px] bg-surface animate-pulse" />)}</div>

export const ErrorBox = ({ text, retry }: { text: string; retry?: () => void }) => (
  <div role="alert" className="rounded-[16px] bg-danger-soft text-danger p-4 flex flex-wrap items-center gap-3">
    <span className="flex-1">{text}</span>
    {retry && <button type="button" onClick={retry} className="h-10 px-4 rounded-[10px] bg-surface font-semibold">Қайталау</button>}
  </div>
)

export const Stat = ({ label, value, sub, tone = 'plain' }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'plain' | 'gold' }) => (
  <div className={`rounded-[16px] px-5 py-4 grid gap-1 ${tone === 'gold' ? 'bg-gold-soft' : 'bg-surface shadow-card'}`}>
    <span className="text-sm text-muted">{label}</span>
    <span className="font-display text-[30px] leading-9 font-semibold tabular">{value}</span>
    {sub && <span className="text-[13px] font-semibold">{sub}</span>}
  </div>
)

/** Icons: stroke SVG, 24 grid. */
const P: Record<string, ReactNode> = {
  today: <path d="M3 11 12 4l9 7v9H3z" />,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
  map: <><circle cx="6" cy="18" r="2.5" /><circle cx="18" cy="6" r="2.5" /><path d="M8.5 18H14a3.5 3.5 0 0 0 0-7h-4a3.5 3.5 0 0 1 0-7h5.5" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  family: <><circle cx="8" cy="7" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M2 20a6 6 0 0 1 12 0M13 20a4 4 0 0 1 8 0" /></>,
  council: <><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4M9 13h6M9 17h6" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></>,
  class: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 9h10M7 13h6" /></>,
  book: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM19 19v2H6" />,
  flag: <path d="M5 21V4h11l-1.5 4L16 12H5" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M12 12h.01" /></>,
  home: <path d="M3 11 12 4l9 7M5 10v10h14V10" />,
  share: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  out: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />,
  ext: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  more: <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>,
}
export const Icon = ({ n, size = 20, className = '' }: { n: keyof typeof P | string; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{P[n]}</svg>
)
