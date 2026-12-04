import assert from 'node:assert/strict'
import type { AttRow, Conduct, Leave } from './api'
import { absentStreak, attention, dailySeries, forceLayout, initials, shortNames, targetLayout, interestGraph, isOutNow, rate, relationGraph, sociogram, weekNotes, yearStart } from './stats'

const a = (student_id: string, session_date: string, status: AttRow['status']): AttRow => ({ student_id, session_date, status })
const note = (student_id: string, happened_at: string): Conduct => ({ id: happened_at, student_id, category: 'late', severity: 1, note: '', happened_at, resolved_at: null, relation: null, with_ids: [], kind: 'late', area: 'duty', positive: false, details: {} })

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
// sociogram: a,b,c choose each other (one group), d,e a pair, f chosen by no one; c, d, e tie the groups; f rejected by 3
const Q = [{ type: 'peers', sign: 'pos' as const, scale: true }, { type: 'peers', sign: 'neg' as const }]
const pick = (...xs: string[]) => xs.map((id) => ({ id, w: 4 }))
const so = sociogram(['a', 'b', 'c', 'd', 'e', 'f'], Q, [
  { respondent: 'a', answers: [pick('b', 'c'), pick('f')] }, { respondent: 'b', answers: [pick('a', 'c'), pick('f')] },
  { respondent: 'c', answers: [pick('a', 'b', 'd'), pick('f')] }, { respondent: 'd', answers: [pick('e'), []] },
  { respondent: 'e', answers: [pick('d', 'c'), []] }, { respondent: 'f', answers: [pick('a'), []] },
  { respondent: 'x', answers: [pick('a'), []] }])  // not in the class: ignored
assert.equal(so.respondents, 6)
assert.deepEqual(so.clusters.map((c) => c.sort()), [['a', 'b', 'c'], ['d', 'e']])
assert.deepEqual(so.bridges, ['c'])  // c has two ties into the other group; d and e one each
assert.deepEqual(so.isolated, ['f'])
assert.equal(so.nodes.get('f')!.negIn, 3)
assert.deepEqual(so.signals.map((x) => [x.id, x.kind]), [['f', 'rejected']])
assert.equal(so.nodes.get('a')!.posIn, 3)
assert.deepEqual(so.leaders, ['a', 'c'])
// interests: shared clubs tie students; a club with one class member makes no group; duplicates count once
const ig = interestGraph(['a', 'b', 'c'], [
  { student_id: 'a', key: 'k1', label: 'Робот' }, { student_id: 'b', key: 'k1', label: 'Робот' }, { student_id: 'b', key: 'k1', label: 'Робот' },
  { student_id: 'a', key: 'k2', label: 'Шахмат' }, { student_id: 'b', key: 'k2', label: 'Шахмат' }, { student_id: 'c', key: 'k3', label: 'Хор' }, { student_id: 'z', key: 'k3', label: 'Хор' }])
assert.deepEqual(ig.ties, [{ a: 'a', b: 'b', shared: ['Робот', 'Шахмат'] }])
assert.deepEqual(ig.groups.map((g) => g.key), ['k1', 'k2'])
assert.equal(ig.count.get('c'), 1)
// good notes are not counted as discipline
assert.deepEqual(weekNotes([...notes, { ...note('t', '2026-11-30T10:00:00'), positive: true }], now), { week: 3, before: 1 })
console.log('stats ok')

// force layout: two tight trios end up apart, everything stays inside the box, same input → same picture
{
  const ids = ['a', 'b', 'c', 'x', 'y', 'z', 'lone']
  const links: [string, string, number][] = [['a', 'b', 2], ['b', 'c', 2], ['a', 'c', 2], ['x', 'y', 2], ['y', 'z', 2], ['x', 'z', 2]]
  const p = forceLayout(ids, links)
  const d = (u: string, v: string) => Math.hypot(p.get(u)!.x - p.get(v)!.x, p.get(u)!.y - p.get(v)!.y)
  const inside = (d('a', 'b') + d('b', 'c') + d('x', 'y') + d('y', 'z')) / 4
  const across = (d('a', 'x') + d('b', 'y') + d('c', 'z')) / 3
  assert.ok(across > inside * 1.5, `groups apart: ${across} vs ${inside}`)
  for (const q of p.values()) assert.ok(q.x >= 60 && q.x <= 580 && q.y >= 60 && q.y <= 580)
  assert.deepEqual(forceLayout(ids, links), p)
}

// labels: a repeated first name gets the surname's initial
assert.deepEqual([...shortNames([{ id: '1', full_name: 'Әлиев Нұржан' }, { id: '2', full_name: 'Бекұлы Нұржан' }, { id: '3', full_name: 'Сейіт Онур' }]).values()], ['Нұржан Ә.', 'Нұржан Б.', 'Онур'])
// target: a lone leader sits in the middle, others on their rings
{
  const t = targetLayout(['a', 'b', 'c'], new Map([['a', 0], ['b', 1], ['c', 3]]))
  assert.deepEqual(t.get('a'), { x: 320, y: 320 })
  assert.equal(Math.round(Math.hypot(t.get('b')!.x - 320, t.get('b')!.y - 320)), 120)
  assert.equal(Math.round(Math.hypot(t.get('c')!.x - 320, t.get('c')!.y - 320)), 265)
}
