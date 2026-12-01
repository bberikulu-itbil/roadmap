import { attendanceSince, classStudents, conductSince, leavesSince, type AttRow, type Conduct, type Leave, type Student } from './api'
import { daysAgo, iso } from './stats'

export type ClassData = { students: Student[]; att: AttRow[]; leaves: Leave[]; notes: Conduct[] }

/** Everything the class screens show: students, 4 weeks of marks, leaves of the last month, 30 days of conduct notes. */
export async function loadClass(classId: string): Promise<ClassData> {
  const students = await classStudents(classId)
  const ids = students.map((s) => s.id)
  const [att, leaves, notes] = await Promise.all([
    attendanceSince(ids, iso(daysAgo(28))),
    leavesSince(ids, daysAgo(30).toISOString()),
    conductSince(ids, daysAgo(30).toISOString()),
  ])
  return { students, att, leaves, notes }
}
