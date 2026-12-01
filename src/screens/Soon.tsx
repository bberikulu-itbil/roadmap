import { ktl, type Klass } from '../lib/api'
import type { MenuItem } from '../lib/menu'
import { Card, Icon } from '../components/ui'

/** A menu section RoadMap does not have yet: says what will be here and opens Key To Life's page meanwhile. */
export default function Soon({ item, cls }: { item: MenuItem; cls: Klass }) {
  return (
    <div className="grid gap-5">
      <h1 className="text-[28px] leading-[34px] font-semibold">{item.label}</h1>
      <Card className="p-6 grid gap-3 max-w-[640px]">
        <span className="size-12 rounded-[12px] bg-accent-soft text-accent grid place-items-center"><Icon n={item.icon} size={24} /></span>
        <p className="font-semibold">Бұл бөлім келесі кезеңде дайын болады.</p>
        <p className="text-muted">{item.about}</p>
        {item.ktl && <a href={ktl(item.ktl(cls.id))} className="justify-self-start h-11 px-4 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">Әзірге Key To Life-та ашу ↗</a>}
      </Card>
    </div>
  )
}
