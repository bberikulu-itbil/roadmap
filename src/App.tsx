import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { classesFor, errText, getMe, ktl, listClasses, signInWithHandoff, signOut, supabase } from './lib/api'
import { loadClass } from './lib/classData'
import { useLoad } from './lib/useLoad'
import { Shell } from './components/Shell'
import { Card, ErrorBox, Skeleton } from './components/ui'
import { Boundary } from './components/Boundary'
import { Ctx } from './ktl/App'
import Login from './screens/Login'
import Today from './screens/Today'
import Students from './screens/Students'
import Discipline from './screens/Discipline'
// class-management screens moved over from Key To Life
import AddUser from './ktl/screens/AddUser'
import Surveys, { SurveyNew, SurveyTry, SurveyView } from './ktl/screens/Surveys'
import Mentor from './ktl/screens/Mentor'
import Journal from './ktl/screens/Journal'
import Resources from './ktl/screens/Resources'
import Projects from './ktl/screens/Projects'
import Council from './ktl/screens/Council'
import Conduct from './ktl/screens/Conduct'
import Leaves from './ktl/screens/Leaves'
import LeaveForm from './ktl/screens/LeaveForm'
import Dorm from './ktl/screens/Dorm'
import ActivityDetail from './ktl/screens/ActivityDetail'

const hashPath = () => window.location.hash.replace(/^#/, '') || '/'
const CLASS_KEY = 'roadmap-class'

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [path, setPath] = useState(hashPath)
  const [handoffErr, setHandoffErr] = useState('')

  useEffect(() => {
    const onHash = () => setPath(hashPath())
    window.addEventListener('hashchange', onHash)
    // One-tap entry from Key To Life: #/auth?th=<one-time token>&next=<path>. The token leaves the address bar at once.
    const q = hashPath().match(/^\/auth\?(.*)$/)
    const th = q && new URLSearchParams(q[1]).get('th')
    if (th) {
      const next = new URLSearchParams(q[1]).get('next') ?? '/'
      const to = next.startsWith('/') ? next : '/'
      history.replaceState(null, '', `${location.pathname}${location.search}#${to}`)
      setPath(to)
      signInWithHandoff(th).catch((e) => setHandoffErr(`Key To Life арқылы кіру сәтсіз: ${errText(e)}. Логин-паролмен кіріңіз.`))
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
  const [seg, arg, arg2] = path.split('?')[0].split('/').filter(Boolean)
  // «Менің сыныбым» merged into «Оқушылар»; «Араласу картасы» is in «Тәртіп → Қарым-қатынас»
  const own = !seg || seg === 'students' || seg === 'class' || seg === 'discipline' || seg === 'analytics' || seg === 'map'
  const data = useLoad(async () => (cls && own ? loadClass(cls.id) : null), [cls?.id, own])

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
  const query = new URLSearchParams(path.split('?')[1] ?? '')
  const c = arg ?? cls.id
  let screen
  if (own) {
    if (data.error) screen = <ErrorBox text={data.error} retry={data.reload} />
    else if (!data.data) screen = <Skeleton />
    else if (!seg) screen = <Today cls={cls} data={data.data} reload={data.reload} />
    // «Анализдер», «Тәртіп ескертпелері» and «Рұқсаттар» merged into «Тәртіп»
    else if (seg === 'discipline' || seg === 'analytics' || seg === 'map') screen = <Discipline key={path} cls={cls} data={data.data} view={seg === 'map' ? 'map' : arg} />
    else screen = <Students cls={cls} data={data.data} selected={seg === 'students' ? arg : undefined} reload={data.reload} />
  }
  else if (seg === 'adduser') screen = <AddUser />
  else if (seg === 'surveys' && arg === 'new') screen = <SurveyNew />
  else if (seg === 'surveys' && arg?.startsWith('try-')) screen = <SurveyTry type={arg.slice(4)} />
  else if (seg === 'surveys' && arg) screen = <SurveyView key={arg} id={arg} />
  else if (seg === 'surveys') screen = <Surveys />
  else if (seg === 'mentor') screen = <Mentor key={path} studentId={arg} classId={query.get('class') ?? cls.id} />
  else if (seg === 'journal') screen = <Journal key={path} classId={c} />
  else if (seg === 'projects') screen = <Projects key={c} classId={c} council />
  else if (seg === 'resources') screen = <Resources key={path} classId={c} />
  else if (seg === 'council') screen = <Council key={path} classId={c} only={['meeting', 'board']} title="Тапсырмалар" />
  else if (seg === 'conduct') screen = <Conduct key={path} openNew={query.get('new') === '1'} />
  else if (seg === 'leaves') screen = <Leaves />
  else if (seg === 'leave') screen = <LeaveForm />
  else if (seg === 'dorm') screen = <Dorm key={path} sub={arg} arg={arg2} />
  else if (seg === 'a' && arg && !arg2 && arg !== 'new') screen = <ActivityDetail key={path} id={arg} />
  else screen = (
    // a Key To Life page that did not move (chats, activities, profile…): open it there
    <Card className="p-6 grid gap-3 max-w-[520px]">
      <p className="font-semibold">Бұл бет Key To Life-та қалды.</p>
      <a href={ktl(path)} className="justify-self-start h-11 px-4 rounded-[12px] bg-accent text-on-accent font-semibold grid place-items-center">Key To Life-та ашу ↗</a>
    </Card>
  )
  return (
    <Ctx.Provider value={{ me, refreshBadge: () => {} }}>
      <Shell me={me} path={path} classes={classes} cls={cls} onClass={pick} onSignOut={() => signOut()}><Boundary key={path}>{screen}</Boundary></Shell>
    </Ctx.Provider>
  )
}
