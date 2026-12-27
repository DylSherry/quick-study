import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { LESSONS, buildLesson, again, comeback, nextLesson, isDone, landmarks } from '../../src/core/lessons'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { seededRng } from '../../src/core/questions'
const els = JSON.parse(readFileSync('public/topics/elements/elements.json', 'utf8')), by = new Map<string, any>(els.map((e: any) => [e.id, e]))
const t0 = new Date(2026, 5, 1, 12).getTime(), hit = recordAnswer(NEW_ITEM, true, t0), found = (ids: string[]) => Object.fromEntries(ids.map((id) => [`elements/find/${id}`, hit]))

describe('the path', () => {
  test('teaches all 118, three to five at a time, first twenty first', () => {
    expect([...new Set(LESSONS.flatMap((l) => l.ids))].sort()).toEqual(els.map((e: any) => e.id).sort())
    for (const l of LESSONS) { expect(l.ids.length).toBeGreaterThanOrEqual(3); expect(l.ids.length).toBeLessThanOrEqual(5); expect(l.ids.every((i) => by.has(i))).toBe(true) }
    expect(LESSONS.slice(0, 5).flatMap((l) => l.ids.map((i) => by.get(i).number))).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
  })
  test('each one teaches something new', () => { const had = new Set<string>(); for (const l of LESSONS) { expect(l.ids.some((i) => !had.has(i)), l.title).toBe(true); l.ids.forEach((i) => had.add(i)) } })
  test('every lesson has a short clue, and the ones about position are true', () => {
    const cell = (sym: string) => els.find((e: any) => e.symbol === sym).center, below = (a: number[], b: number[]) => a[0] === b[0] && Math.round(a[1]) - Math.round(b[1]) === 1
    let checked = 0
    for (const l of LESSONS) {
      expect(l.clue.length).toBeGreaterThan(10); expect(l.clue.length).toBeLessThanOrEqual(56)
      const m = l.clue.match(/^Right under (.+)\.$/); if (!m) continue
      const up = m[1].split(/, | and /); expect(up).toHaveLength(l.ids.length); checked++
      up.forEach((u, i) => expect(below(by.get(l.ids[i]).center, cell(u)), `${l.ids[i]} under ${u}`).toBe(true))
    }
    expect(checked).toBe(7)
    for (const [a, b] of [['Au', 'Ag'], ['Pb', 'Sn'], ['Ag', 'Cu'], ['I', 'Br'], ['Am', 'Eu']]) expect(below(cell(a), cell(b)), a).toBe(true)
  })
  test('each lesson is one run along a row or down a column', () => {
    for (const l of LESSONS.slice(5)) { const c = l.ids.map((i) => by.get(i).center), same = (k: number) => new Set(c.map((x: number[]) => x[k])).size === 1; expect(same(0) || same(1) || l.title === 'Bottom left', l.title).toBe(true) }
  })
  test('moves on once everything in a lesson has been found', () => {
    expect(nextLesson({})).toBe(0); expect(nextLesson(found(LESSONS[0].ids))).toBe(1)
    expect(isDone(found(LESSONS[0].ids.slice(1)), LESSONS[0])).toBe(false); expect(nextLesson(found(els.map((e: any) => e.id)))).toBe(-1)
  })
})
describe('one lesson', () => {
  const ids = LESSONS[5].ids, make = (s: number) => buildLesson(ids, ['el-h', 'el-c'], ['el-o', 'el-n'], seededRng(s))
  test('look, gaps, place, mix, with each element in every part', () => {
    for (let s = 0; s < 30; s++) {
      const x = make(s); expect(x.map((q) => q.stage).join(' ')).toBe('look gap gap gap gap place place place place mix mix mix mix mix mix')
      for (const st of ['gap', 'place']) expect(x.filter((q) => q.stage === st).map((q) => q.id).sort()).toEqual([...ids].sort())
      expect(x.filter((q) => q.stage === 'gap').map((q) => q.hide.length)).toEqual([1, 2, 2, 4])
      for (let i = 1; i < x.length; i++) { expect(x[i].id === x[i - 1].id && i > 1).toBe(false); expect(x[i].hide).toContain(x[i].id) }
      expect(x.at(-1)!.hide).toEqual([...ids, 'el-h', 'el-c', 'el-o', 'el-n'])
    }
  })
  test('a miss comes back within the same part', () => { const x = again(make(1), 1); expect(x[5]).toEqual(x[1]); expect(x[6].stage).toBe('place'); expect(x).toHaveLength(16) })
  test('older ones only come back once found, fading first', () => {
    expect(comeback(3, {}, t0, seededRng(1))).toEqual([])
    const p = found(LESSONS.slice(0, 3).flatMap((l) => l.ids)), now = t0 + 5 * 864e5
    for (const id of Object.keys(p)) if (id !== 'elements/find/el-o') p[id] = { ...hit, last: now, lastRight: now }
    for (let s = 0; s < 10; s++) { const c = comeback(3, p, now, seededRng(s)); expect(c).toHaveLength(3); expect(c[0]).toBe('el-o') }
  })
})
describe('landmarks', () => {
  test('never shows the target, always hides a few known ones, shows the rest', () => {
    const p = found(els.slice(0, 60).map((e: any) => e.id))
    for (let s = 0; s < 40; s++) { const m = landmarks(els, p, 'el-co', t0, seededRng(s)); expect(m.has('el-co')).toBe(false); expect(m.has('el-ds')).toBe(false); expect(m.size).toBeGreaterThan(40); expect(m.size).toBeLessThan(52); expect(m.has('el-fe') && m.has('el-ni')).toBe(false) }
  })
  test('a beginner still gets a few', () => { const m = landmarks(els, {}, 'el-fe', t0, seededRng(1)); expect(m.has('el-fe')).toBe(false); expect(m.size).toBeGreaterThanOrEqual(4) })
})
