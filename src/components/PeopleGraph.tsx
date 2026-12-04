import type { Point } from '../lib/stats'

export type GNode = { id: string; label: string; r: number; fill: string; dim?: boolean }
export type GEdge = { a: string; b: string; color: string; width: number; dash?: string; arrow?: boolean }

/** A class drawn as people and lines; used by «Социометрия» and «Араласу картасы». Click a person to see only their lines. */
export default function PeopleGraph({ nodes, edges, pos, pick, onPick, label, rings }: {
  nodes: GNode[]; edges: GEdge[]; pos: Map<string, Point>; pick: string | null; onPick: (id: string | null) => void; label: string
  rings?: { r: number; label: string }[]
}) {
  const near = (e: GEdge) => !pick || e.a === pick || e.b === pick
  const linked = new Set(pick ? edges.filter(near).flatMap((e) => [e.a, e.b]) : [])
  const colors = [...new Set(edges.filter((e) => e.arrow).map((e) => e.color))]
  const rOf = new Map(nodes.map((n) => [n.id, n.r]))
  return (
    <svg viewBox="0 0 640 640" className="w-full h-auto select-none" role="img" aria-label={label}>
      <defs>
        {colors.map((c) => (
          <marker key={c} id={`arr${c.slice(1)}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" fill={c} />
          </marker>
        ))}
      </defs>
      <rect width={640} height={640} fill="transparent" onClick={() => onPick(null)} />
      {rings?.map((g, i) => (
        <g key={g.label} pointerEvents="none">
          <circle cx={320} cy={320} r={g.r} fill={i === 0 ? '#fef3c7' : 'none'} fillOpacity={0.6} stroke="#cbd2de" strokeDasharray="4 6" />
          <text x={320} y={320 - g.r + 13} textAnchor="middle" fontSize={11} fill="#8a94a6" fontWeight={600}>{g.label}</text>
        </g>
      ))}
      {edges.map((e, i) => {
        const p = pos.get(e.a), q = pos.get(e.b)
        if (!p || !q) return null
        // stop the line at the edge of the target circle so the arrow head shows
        const len = Math.max(Math.hypot(q.x - p.x, q.y - p.y), 1), cut = e.arrow ? (rOf.get(e.b) ?? 8) + 3 : 0
        return <line key={i} x1={p.x} y1={p.y} x2={q.x - ((q.x - p.x) / len) * cut} y2={q.y - ((q.y - p.y) / len) * cut}
          stroke={e.color} strokeWidth={e.width} strokeDasharray={e.dash} strokeLinecap="round" opacity={near(e) ? 0.85 : 0.07}
          markerEnd={e.arrow ? `url(#arr${e.color.slice(1)})` : undefined} />
      })}
      {nodes.map((n) => {
        const p = pos.get(n.id)
        if (!p) return null
        const on = pick === n.id, off = !!pick && !on && !linked.has(n.id)
        return (
          <g key={n.id} onClick={() => onPick(on ? null : n.id)} className="cursor-pointer" opacity={off ? 0.35 : n.dim ? 0.6 : 1}>
            <title>{n.label}</title>
            <circle cx={p.x} cy={p.y} r={n.r} fill={n.fill} stroke={on ? '#c9a23c' : '#16264f'} strokeWidth={on ? 4 : 2} />
            <text x={p.x} y={p.y + n.r + 14} textAnchor="middle" fontSize={12.5} fontWeight={on ? 700 : 500} fill="#111a2e"
              stroke="#ffffff" strokeWidth={4} paintOrder="stroke">{n.label}</text>
          </g>
        )
      })}
    </svg>
  )
}
