import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { classesFor, errText, getMe, ktl, listClasses, signInWithHandoff, signOut, supabase } from './lib/api'
import { loadClass } from './lib/classData'
import { MENU } from './lib/menu'
import { useLoad } from './lib/useLoad'
import { Shell } from './components/Shell'
import { Card, ErrorBox, Skeleton } from './components/ui'
import Login from './screens/Login'
import Today from './screens/Today'
import Students from './screens/Students'
import Soon from './screens/Soon'

const hashPath = () => window.location.hash.replace(/^#/, '') || '/'
const CLASS_KEY = 'roadmap-class'

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [path, setPath] = useState(hashPath)
  const [handoffErr, setHandoffErr] = useState('')

  useEffect(() => {
    const onHash = () => setPath(hashPath())
    window.addEventListener('hashchange', onHash)
    // One-tap entry from Key To Life: #/auth?th=<one-time token>. The token leaves the address bar at once.
    const m = hashPath().match(/^\/auth\?th=([^&]+)/)
    if (m) {
      history.replaceState(null, '', `${location.pathname}${location.search}#/`)
      setPath('/')
      signInWithHandoff(decodeURIComponent(m[1])).catch((e) => setHandoffErr(`Key To Life арқылы кіру сәтсіз: ${errText(e)}. Логин-паролмен кіріңіз.`))
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => { window.removeEventListener('hashchange', onHash); sub.subscription.unsubscribe() }
  }, [])

  if (session === undefined) return <div className="p-6"><Skeleton /></div>
  if (!session) return <Login note={handoffErr} />
  return <Signed userId={session.user.id} path={path} />
}

function Signed({ userId, path }: { userId: string; path: string }) {
  const base = useLoad(async () => { const [me, all] = await Promise.all([getMe(userId), listClasses()]); return { me, classes: classesFor(me, all) } }, [userId])
  const [classId, setClassId] = useState(() => localStorage.getItem(CLASS_KEY) ?? '')
  const cls = base.data && (base.data.classes.find((c) => c.id === classId) ?? base.data.classes[0])
  const data = useLoad(async () => (cls ? loadClass(cls.id) : null), [cls?.id])

  if (base.error) return <div className="p-6"><ErrorBox text={base.error} retry={base.reload} /></div>
  if (!base.data) return <div className="p-6"><Skeleton /></div>
  const { me, classes } = base.data
  if (!cls) return (
    <div className="min-h-screen grid place-items-center p-6">
      <Card className="p-6 max-w-[440px] grid gap-3 text-center">
        <h1 className="text-2xl font-semibold">RoadMap — сынып жетекшілеріне</h1>
        <p className="text-muted">Бұл сайт сынып жетекшісі мен тәрбиешіге арналған. Сізге сынып бекітілмеген.</p>
        <a href={ktl('/')} className="h-11 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">Key To Life-қа оралу</a>
        <button type="button" onClick={() => signOut()} className="h-11 text-danger font-semibold">Басқа аккаунтпен кіру</button>
      </Card>
    </div>
  )

  const pick = (id: string) => { localStorage.setItem(CLASS_KEY, id); setClassId(id); location.hash = '#/' }
  const [seg, arg] = path.split('?')[0].split('/').filter(Boolean)
  let screen
  if (data.error) screen = <ErrorBox text={data.error} retry={data.reload} />
  else if (!data.data) screen = <Skeleton />
  else if (!seg) screen = <Today cls={cls} data={data.data} reload={data.reload} />
  else if (seg === 'students') screen = <Students cls={cls} data={data.data} selected={arg} />
  else {
    const item = MENU.find((m) => m.path === `/${seg}`)
    screen = item ? <Soon item={item} cls={cls} /> : <ErrorBox text="Бет табылмады" />
  }
  return <Shell me={me} path={path} classes={classes} cls={cls} onClass={pick} onSignOut={() => signOut()}>{screen}</Shell>
}
