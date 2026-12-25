import { describe, test, expect } from 'vitest'
import { loadProgress, saveProgress, mergeProgress, STORAGE_KEY, OLD_KEY, type Storage } from '../../src/core/progressStore'
import { itemState } from '../../src/core/knowledge'

const mem = (init: Record<string, string> = {}): Storage & { data: Map<string, string> } => {
  const data = new Map(Object.entries(init))
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) }
}
const p = { days: 2, gap: 3, last: 1000, lastRight: 1000, seen: 2, right: 2 }
const v2 = (data: unknown) => mem({ [STORAGE_KEY]: JSON.stringify({ version: 2, data }) })
const old = (data: unknown) => mem({ [OLD_KEY]: JSON.stringify({ version: 1, data }) })

describe('progress store', () => {
  test('saves and loads', () => { const s = mem(); saveProgress(s, { 'g/flags/fr': p }); expect(loadProgress(s)).toEqual({ 'g/flags/fr': p }) })
  test.each([['nothing', mem()], ['broken text', mem({ [STORAGE_KEY]: '{oops' })], ['null', mem({ [STORAGE_KEY]: 'null' })], ['a list', mem({ [STORAGE_KEY]: '[1]' })]])('%s loads as empty', (_, s) => expect(loadProgress(s)).toEqual({}))
  test('drops damaged entries, keeps good ones', () => expect(loadProgress(v2({ good: p, bad: { ...p, gap: null }, worse: 'x' }))).toEqual({ good: p }))
})

describe('moving old progress over', () => {
  const now = Date.now()
  const o = (strength: number, correct: number) => ({ strength, stabilityDays: 8, lastSeen: now, seen: 5, correct })
  const got = loadProgress(old({ twice: o(0.75, 2), once: o(0.5, 1), missed: o(0.2, 3), never: o(0, 0) }))
  test('right twice counts as known, once as a start, last missed as neither', () => {
    expect(Object.fromEntries(Object.entries(got).map(([k, v]) => [k, itemState(v, now)]))).toEqual({ twice: 'known', once: 'learning', missed: 'lost', never: 'lost' })
  })
  test('the old copy is left alone, and new progress wins once it exists', () => {
    const s = old({ once: o(0.5, 1) }); saveProgress(s, { new: p })
    expect(s.data.has(OLD_KEY)).toBe(true)
    expect(loadProgress(s)).toEqual({ new: p })
  })
})

test('merging keeps the more recent record of each country', () => {
  const newer = { ...p, last: 9000, gap: 7 }
  expect(mergeProgress({ a: p, b: newer }, { a: newer, b: p, c: p })).toEqual({ a: newer, b: newer, c: p })
})
