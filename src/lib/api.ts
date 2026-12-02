import { supabase, type Me } from '../ktl/lib/api'

/* Same Supabase project as Key To Life: one account, the same tables, the same row rules (RLS). One client for both. */
export { supabase }

/** Key To Life, for actions that stay there (quick, phone-first): conduct notes, leaves, dorm checks. */
export const KTL_URL = (import.meta.env.VITE_KTL_URL as string | undefined) ?? 'https://app.qostbil.edu.kz/'
export const ktl = (path: string) => `${KTL_URL.replace(/\/$/, '')}/#${path}`

export type Role = 'student' | 'teacher' | 'class_teacher' | 'deputy' | 'admin'
export type Mark = 'present' | 'late' | 'excused' | 'absent'
export type { Me }
export type Klass = { id: string; name: string; grade: number; teacher_id: string | null; tutor_id: string | null }
export type Student = { id: string; full_name: string; photo: string | null; parliament: boolean }
export type AttRow = { student_id: string; session_date: string; status: Mark }
export type Leave = { id: string; student_id: string; kind: string; starts_at: string; ends_at: string; category: string; reason: string; status: string; created_at: string }
export type Relation = 'conflict' | 'friendship'
export type Conduct = { id: string; student_id: string; category: string; severity: number; note: string; happened_at: string; resolved_at: string | null; relation: Relation | null; with_ids: string[]
  kind: string; area: string; positive: boolean; details: Record<string, string> }

export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e)
  if (m.includes('Invalid login credentials')) return 'ЖСН немесе құпия сөз қате'
  if (m.includes('Failed to fetch')) return 'Интернет байланысын тексеріңіз'
  return m   // our RPCs raise Kazakh text
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function ok<T = any>(p: PromiseLike<{ data: any; error: unknown }>): Promise<T> {
  const { data, error } = await p
  if (error) throw new Error(errText(error))
  return data
}

export const emailFor = (iin: string) => `${iin}@users.lyceum-life.app`
export const signIn = (iin: string, password: string) => ok(supabase.auth.signInWithPassword({ email: emailFor(iin.trim()), password }))
export const signOut = () => supabase.auth.signOut()
/** One-tap entry from Key To Life: a one-time sign-in token made for this user, so RoadMap gets a session of its own. */
export const signInWithHandoff = (tokenHash: string) => ok(supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' }))

export { getMe } from '../ktl/lib/api'

export const listClasses = () =>
  ok(supabase.from('classes').select('id, name, grade, teacher_id, tutor_id').order('grade').order('name')) as Promise<Klass[]>

/** RoadMap is for class teachers and tutors; deputies and the admin see every class to monitor. */
export const isOverseer = (me: Me) => me.role === 'deputy' || me.role === 'admin'
export const classesFor = (me: Me, all: Klass[]) => isOverseer(me) ? all : all.filter((c) => c.teacher_id === me.id || c.tutor_id === me.id)

export const classStudents = (classId: string) =>
  ok(supabase.from('profiles').select('id, full_name, photo, parliament').eq('class_id', classId).eq('role', 'student').is('removed_at', null).order('full_name')) as Promise<Student[]>

export const attendanceSince = (ids: string[], since: string) => ids.length
  ? ok(supabase.from('attendance').select('student_id, session_date, status').in('student_id', ids).gte('session_date', since)) as Promise<AttRow[]>
  : Promise.resolve([] as AttRow[])

/** Leaves that have not ended yet (pending or approved), plus the last month for history. */
export const leavesSince = (ids: string[], since: string) => ids.length
  ? ok(supabase.from('leave_requests').select('id, student_id, kind, starts_at, ends_at, category, reason, status, created_at').in('student_id', ids).gte('ends_at', since).order('starts_at', { ascending: false }).limit(300)) as Promise<Leave[]>
  : Promise.resolve([] as Leave[])

/** All notes, good ones too (`positive`); stats that count problems skip the good ones. */
export const conductSince = (ids: string[], since: string) => ids.length
  ? ok(supabase.from('conduct_notes').select('id, student_id, category, severity, note, happened_at, resolved_at, relation, with_ids, kind, area, positive, details').in('student_id', ids).gte('happened_at', since).order('happened_at', { ascending: false }).limit(500)) as Promise<Conduct[]>
  : Promise.resolve([] as Conduct[])

/** Conflicts and good relations that touch the class: written about one of its students or naming one in «Кіммен». */
export const relationsSince = (ids: string[], since: string) => ids.length
  ? ok(supabase.from('conduct_notes').select('id, student_id, category, severity, note, happened_at, resolved_at, relation, with_ids, kind, area, positive, details')
    .not('relation', 'is', null).gte('happened_at', since).or(`student_id.in.(${ids.join(',')}),with_ids.ov.{${ids.join(',')}}`)
    .order('happened_at', { ascending: false }).limit(1000)) as Promise<Conduct[]>
  : Promise.resolve([] as Conduct[])

/** Every «Социометрия» survey of the class with its answers (class teacher and tutor only; checked in the database). */
export type SocioRow = { survey_id: string; title: string; created_at: string; questions: { type: string; q: string; sign?: 'pos' | 'neg'; scale?: boolean }[]; respondent: string | null; answers: unknown[] | null }
export const sociometry = (classId: string) => ok(supabase.rpc('sociometry', { p_class: classId })) as Promise<SocioRow[]>

/** What a class takes part in (clubs, contests, certificates) and its latest Holland / MI answers. */
export type InterestRow = { student_id: string; source: 'activity' | 'contest' | 'cert' | 'test'; key: string; label: string; data: unknown }
export const classInterests = (classId: string) => ok(supabase.rpc('class_interests', { p_class: classId })) as Promise<InterestRow[]>

export const decideLeave = (id: string, approve: boolean) =>
  ok(supabase.rpc('decide_leave', { p_id: id, p_approve: approve, p_note: null })) as Promise<string>
