import { describe, test, expect } from 'vitest'
import { itemState, placeState, tally } from '../../src/core/knowledge'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { buildRound } from '../../src/core/round'
import { weekOf, dayKey } from '../../src/core/days'
import { seededRng, type Item } from '../../src/core/questions'

const DAY = 86_400_000, t0 = Date.UTC(2026, 0, 1)
const once = recordAnswer(NEW_ITEM, true, t0)

describe('itemState', () => {
  test('never seen is new', () => expect(itemState(undefined, t0)).toBe('new'))
  test('one right answer makes it known, and it stays known the next day', () => {
    expect(itemState(once, t0)).toBe('known')
    expect(itemState(once, t0 + DAY)).toBe('known')
  })
  test('left alone it fades, then is lost', () => {
    expect(itemState(once, t0 + 4 * DAY)).toBe('fading')
    expect(itemState(once, t0 + 30 * DAY)).toBe('lost')
  })
  test('more practice lasts longer', () => {
    const more = recordAnswer(recordAnswer(once, true, t0), true, t0)
    expect(itemState(more, t0 + 4 * DAY)).toBe('known')
  })
  test('a wrong answer means not known', () => {
    expect(itemState(recordAnswer(NEW_ITEM, false, t0), t0)).toBe('lost')
    expect(itemState(recordAnswer(once, false, t0), t0)).toBe('lost')
  })
})

test('a country takes its best state across modes', () => {
  const p = { 'g/flags/ke': recordAnswer(NEW_ITEM, false, t0), 'g/find/ke': once }
  expect(placeState(p, 'g', ['flags', 'capitals', 'find'], 'ke', t0)).toBe('known')
})

test('tally counts fading countries as still in your world', () => {
  const p = { 'g/flags/ke': once, 'g/flags/ug': { ...once, lastSeen: t0 - 4 * DAY }, 'g/flags/tz': { ...once, lastSeen: t0 - 60 * DAY } }
  const t = tally(p, 'g', ['flags'], ['ke', 'ug', 'tz', 'za'], t0)
  expect(t.have).toBe(2)
  expect(t.fading).toEqual(['ug'])
})

describe('buildRound', () => {
  const items: Item[] = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, group: 'A' }))
  const base = { items, topic: 'g', modes: ['flags', 'capitals'], now: t0, n: 10 }
  test('ten different countries', () => {
    const r = buildRound({ ...base, progress: {}, rng: seededRng(1) })
    expect(new Set(r.map((q) => q.item.id)).size).toBe(10)
  })
  test('fading ones come first but leave room for new ones', () => {
    const progress = Object.fromEntries(items.slice(0, 20).map((i) => [`g/flags/${i.id}`, { ...once, lastSeen: t0 - 4 * DAY }]))
    const r = buildRound({ ...base, modes: ['flags'], progress, rng: seededRng(2) })
    const old = r.filter((q) => progress[`g/flags/${q.item.id}`]).length
    expect(old).toBe(6)
  })
  test('refresh asks only fading countries, in the mode that is fading', () => {
    const progress = { 'g/capitals/c3': { ...once, lastSeen: t0 - 4 * DAY }, 'g/flags/c4': once }
    const r = buildRound({ ...base, progress, refresh: true, rng: seededRng(3) })
    expect(r.map((q) => [q.item.id, q.modeId])).toEqual([['c3', 'capitals']])
  })
  test('small groups give short rounds', () => {
    expect(buildRound({ ...base, items: items.slice(0, 3), progress: {}, rng: seededRng(4) })).toHaveLength(3)
  })
})

test('week runs Monday to Sunday and marks played days', () => {
  const fri = new Date(2026, 11, 25, 9)
  const w = weekOf(['2026-12-21', '2026-12-25', '2026-12-13'], fri)
  expect(w.map((d) => d.name).join(' ')).toBe('Mon Tue Wed Thu Fri Sat Sun')
  expect(w.map((d) => d.played)).toEqual([true, false, false, false, true, false, false])
  expect(w.findIndex((d) => d.today)).toBe(4)
  expect(dayKey(fri)).toBe('2026-12-25')
})
