import { describe, test, expect } from 'vitest'
import { NEW_ITEM, recordAnswer, type ItemProgress } from '../../src/core/mastery'
import { isTricky, trickyNow, trickyCount } from '../../src/core/knowledge'
import { trickyRound } from '../../src/core/round'
import { seededRng } from '../../src/core/questions'
const DAY = 864e5, t0 = new Date(2026, 5, 1, 12).getTime()
/** 'x' missed, 'o' right, '|' a day passes. */
const play = (s: string) => { let p: ItemProgress = NEW_ITEM, t = t0; for (const c of s) if (c === '|') t += DAY; else p = recordAnswer(p, c === 'o', t += 1000); return { p, t } }
const now = (s: string) => { const { p, t } = play(s); return trickyNow(p, t) }

describe('what counts as tricky', () => {
  test('one miss is just a slip, two is a pattern', () => { expect(now('xo|')).toBe(false); expect(now('xx')).toBe(true); expect(now('x|x')).toBe(true) })
  test('never answered or always right is never tricky', () => { expect(trickyNow(undefined, t0)).toBe(false); expect(now('o|o|o')).toBe(false) })
  test('right today: off the list, back tomorrow, gone for good once right again', () => {
    expect(now('xxo')).toBe(false); expect(now('xxo|')).toBe(true); expect(now('xxo|o')).toBe(false); expect(now('xxo|o|||')).toBe(false)
    expect(isTricky(play('xxo').p)).toBe(true); expect(isTricky(play('xxo|o').p)).toBe(false)
  })
  test('comes back if you start missing it again', () => { expect(now('xxo|o|x|')).toBe(true) })
})
describe('the round', () => {
  const items = Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, group: i % 2 ? 'A' : 'B' }))
  const progress = { ...Object.fromEntries(items.slice(0, 14).map((x, i) => [`g/flags/${x.id}`, play('x'.repeat(i + 2)).p])), 'g/capitals/c0': play('xx').p, 'g/capitals/c20': play('xo').p, 'other/flags/c25': play('xxx').p }
  const o = { items, topic: 'g', modes: ['flags', 'capitals'], progress, now: t0 + 60_000, n: 10, rng: seededRng(2) }
  test('asks exactly the things missed, in the way they were missed, worst first', () => {
    const r = trickyRound(o)
    expect(r).toHaveLength(10)
    expect(r.map((a) => `${a.modeId}/${a.item.id}`).sort()).toEqual(Array.from({ length: 10 }, (_, i) => `flags/c${i + 4}`).sort())
  })
  test('counts each skill on its own and stays inside its own topic', () => {
    expect(trickyCount(progress, 'g', o.modes, items.map((i) => i.id), o.now)).toBe(15)
    expect(trickyRound({ ...o, n: 99 }).map((a) => `${a.modeId}/${a.item.id}`)).toContain('capitals/c0')
    expect(trickyRound({ ...o, n: 99 }).some((a) => a.item.id === 'c20' || a.item.id === 'c25')).toBe(false)
  })
  test('nothing tricky, nothing asked', () => expect(trickyRound({ ...o, progress: {} })).toEqual([]))
})
