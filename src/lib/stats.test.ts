import assert from 'node:assert/strict'
import type { AttRow, Conduct, Leave } from './api'
import { absentStreak, attention, dailySeries, initials, isOutNow, rate, relationGraph, weekNotes, yearStart } from './stats'

const a = (student_id: string, session_date: string, status: AttRow['status']): AttRow => ({ student_id, session_date, status })
const note = (student_id: string, happened_at: string): Conduct => ({ id: happened_at, student_id, category: 'late', severity: 1, note: '', happened_at, resolved_at: null, relation: null, with_ids: [] })

assert.equal(rate([]), null)
assert.equal(rate([a('s', '2026-12-01', 'present'), a('s', '2026-12-01', 'late'), a('s', '2026-12-01', 'absent'), a('s', '2026-12-01', 'excused')]), 50)

// streak: latest days with only absent marks; a day with any present mark breaks it
const att = [a('s', '2026-11-27', 'present'), a('s', '2026-11-28', 'absent'), a('s', '2026-11-30', 'absent'), a('s', '2026-12-01', 'absent'), a('s', '2026-12-01', 'absent'), a('t', '2026-12-01', 'absent')]
assert.equal(absentStreak(att, 's'), 3)
assert.equal(absentStreak(att, 'x'), 0)
assert.equal(absentStreak([...att, a('s', '2026-12-01', 'late')], 's'), 0)

const now = new Date('2026-12-01T12:00:00')
const notes = [note('t', '2026-11-30T09:00:00'), note('t', '2026-11-29T09:00:00'), note('s', '2026-11-20T09:00:00'), note('s', '2026-11-30T09:00:00')]
assert.deepEqual(attention(['s', 't'], att, notes, now), [{ student_id: 's', kind: 'absent', count: 3 }, { student_id: 't', kind: 'conduct', count: 2 }])
assert.deepEqual(weekNotes(notes, now), { week: 3, before: 1 })

const series = dailySeries(att, 5, now)
assert.deepEqual(series.map((d) => d.date), ['2026-11-27', '2026-11-28', '2026-11-30', '2026-12-01'])
assert.equal(series[0].pct, 100)
assert.equal(series[3].pct, 0)

const leave = (status: string, s: string, e: string): Leave => ({ id: '1', student_id: 's', kind: 'outside', starts_at: s, ends_at: e, category: '', reason: '', status, created_at: s })
const t = now.getTime()
assert.equal(isOutNow(leave('approved', '2026-12-01T10:00:00', '2026-12-01T15:00:00'), t), true)
assert.equal(isOutNow(leave('approved', '2026-12-01T13:00:00', '2026-12-01T15:00:00'), t), false)
assert.equal(isOutNow(leave('pending_class_teacher', '2026-12-01T10:00:00', '2026-12-01T15:00:00'), t), false)

assert.equal(initials('Айгерім Серікқызы'), 'АС')
// relation graph: pairs inside the class, group notes link everyone, outsiders and plain notes ignored
const rel = (student_id: string, relation: 'conflict' | 'friendship', with_ids: string[]): Conduct => ({ ...note(student_id, '2026-11-01T09:00:00'), relation, with_ids })
const g = relationGraph(['a', 'b', 'c', 'd'], [rel('a', 'friendship', ['b']), rel('b', 'friendship', ['a', 'out']), rel('c', 'conflict', ['a', 'b']), note('d', '2026-11-01T09:00:00')])
const tie = (x: string, y: string) => g.ties.find((t) => t.a === x && t.b === y)
assert.deepEqual(tie('a', 'b'), { a: 'a', b: 'b', good: 2, bad: 1 })
assert.deepEqual(tie('a', 'c'), { a: 'a', b: 'c', good: 0, bad: 1 })
assert.equal(g.ties.length, 3)
assert.deepEqual(g.lonely, ['c', 'd'])
assert.equal(yearStart(new Date('2026-12-02')).getFullYear(), 2026)
assert.equal(yearStart(new Date('2027-03-02')).getFullYear(), 2026)
console.log('stats ok')
