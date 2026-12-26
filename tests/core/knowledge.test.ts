import { describe, test, expect } from 'vitest'
import { placeState, tally } from '../../src/core/knowledge'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { buildRound, todayRound, refreshRound, requeue } from '../../src/core/round'
import { weekOf, dayKey } from '../../src/core/days'
import { seededRng, type Item } from '../../src/core/questions'

const DAY = 86_400_000, t0 = new Date(2026, 0, 20, 12).getTime()
const start = (ago: number) => recordAnswer(NEW_ITEM, true, t0 - ago * DAY)
const known = (ago: number) => recordAnswer(start(ago + 1), true, t0 - ago * DAY)
const missed = recordAnswer(NEW_ITEM, false, t0 - DAY)

test('a country takes its best state across modes', () => {
  expect(placeState({ 'g/flags/ke': missed, 'g/find/ke': known(0) }, 'g', ['flags', 'capitals', 'find'], 'ke', t0)).toBe('known')
})
test('tally counts everything you know, from the first right answer', () => {
  const t = tally({ 'g/flags/ke': known(0), 'g/flags/ug': known(5), 'g/flags/tz': start(0), 'g/flags/za': known(60) }, 'g', ['flags'], ['ke', 'ug', 'tz', 'za', 'ng'], t0)
  expect(t).toEqual({ have: 3, fading: ['ug'] })
})

const items: Item[] = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}`, group: i < 20 ? 'A' : 'B' }))
const base = { items, topic: 'g', modes: ['flags', 'capitals'], now: t0, n: 10 }

describe('a normal round', () => {
  test('ten different countries', () => {
    expect(new Set(buildRound({ ...base, progress: {}, rng: seededRng(1) }).map((q) => q.item.id)).size).toBe(10)
  })
  test('due ones come first but leave room for new ones', () => {
    const progress = Object.fromEntries(items.slice(0, 20).map((i) => [`g/flags/${i.id}`, known(5)]))
    const r = buildRound({ ...base, modes: ['flags'], progress, rng: seededRng(2) })
    expect(r.filter((q) => progress[`g/flags/${q.item.id}`])).toHaveLength(6)
  })
  test('small groups give short rounds', () => expect(buildRound({ ...base, items: items.slice(0, 3), progress: {}, rng: seededRng(4) })).toHaveLength(3))
})

describe("today's ten", () => {
  test('a new player gets ten new countries from the suggested region', () => {
    const r = todayRound({ ...base, progress: {}, rng: seededRng(1), region: 'B' })
    expect(r).toHaveLength(10)
    expect(r.every((q) => q.item.group === 'B')).toBe(true)
  })
  test('with a backlog it is seven to revise and three new, never the whole pile', () => {
    const progress = Object.fromEntries(items.slice(0, 30).map((i) => [`g/capitals/${i.id}`, known(6)]))
    const r = todayRound({ ...base, progress, rng: seededRng(2), region: 'B' })
    const old = r.filter((q) => progress[`g/capitals/${q.item.id}`])
    expect([old.length, r.length]).toEqual([7, 10])
    expect(old.every((q) => q.modeId === 'capitals')).toBe(true)
  })
  test('the ones closest to being lost come first', () => {
    const progress = Object.fromEntries(items.map((i, k) => [`g/flags/${i.id}`, known(k < 10 ? 12 : 4)]))
    const r = todayRound({ ...base, modes: ['flags'], progress, rng: seededRng(3), region: 'A' })
    expect(r.every((q) => Number(q.item.id.slice(1)) < 10)).toBe(true)
  })
  test('yesterday\'s new ones come back today, today\'s do not', () => {
    const r = todayRound({ ...base, items: items.slice(0, 2), modes: ['flags'], progress: { 'g/flags/c0': start(1), 'g/flags/c1': start(0) }, rng: seededRng(4), region: 'A' })
    expect(r[0].item.id === 'c0' || r[1]?.item.id === 'c0').toBe(true)
  })
  test('when everything is fresh it still gives a round', () => {
    const progress = Object.fromEntries(items.flatMap((i) => [[`g/flags/${i.id}`, known(0)], [`g/capitals/${i.id}`, known(0)]]))
    expect(todayRound({ ...base, progress, rng: seededRng(5), region: 'A' })).toHaveLength(10)
  })
})

describe('refreshing', () => {
  const o = (progress: Record<string, any>) => ({ ...base, modes: ['flags', 'type', 'capitals'], progress, rng: seededRng(4) })
  test('asks only about countries that are fading, nearest to lost first, ten at most', () => {
    const p: Record<string, any> = { 'g/flags/c0': known(0), 'g/flags/c1': known(60), 'g/flags/c2': start(1) }
    for (let i = 10; i < 25; i++) p[`g/flags/c${i}`] = known(4 + (i % 8))
    const r = refreshRound(o(p)), age = (id: string) => 4 + (Number(id.slice(1)) % 8)
    expect(r).toHaveLength(10)
    for (const a of r) expect(Number(a.item.id.slice(1))).toBeGreaterThanOrEqual(10)
    const left = Object.keys(p).map((k) => k.split('/')[2]).filter((id) => Number(id.slice(1)) >= 10 && !r.some((a) => a.item.id === id))
    expect(Math.min(...r.map((a) => age(a.item.id)))).toBeGreaterThanOrEqual(Math.max(...left.map(age)))
  })
  test('asks for the thing that is fading, and spotting rather than typing', () => {
    expect(refreshRound(o({ 'g/capitals/c1': known(5) })).map((a) => a.modeId)).toEqual(['capitals'])
    expect(refreshRound(o({ 'g/flags/c1': known(5), 'g/type/c1': known(5) })).map((a) => a.modeId)).toEqual(['flags'])
  })
  test('one right answer brings a country back to full colour', () => {
    const p = { 'g/flags/c1': known(5) }
    expect(placeState({ 'g/flags/c1': recordAnswer(p['g/flags/c1'], true, t0) }, 'g', ['flags'], 'c1', t0)).toBe('known')
  })
  test('nothing fading, nothing to ask', () => expect(refreshRound(o({ 'g/flags/c1': known(0) }))).toEqual([]))
})
describe('typing', () => {
  test('one lucky answer that has faded does not unlock typing', () => {
    const r = buildRound({ ...base, modes: ['flags', 'type'], items: items.slice(0, 1), progress: { 'g/flags/c0': start(5) }, rng: seededRng(1) })
    expect(r[0].modeId).toBe('flags')
  })
  const modes = ['flags', 'type']
  test('mixed rounds never ask you to type a flag you have not learned to spot', () => {
    const r = buildRound({ ...base, modes, progress: { 'g/flags/c0': start(1) }, rng: seededRng(1) })
    expect(r.every((q) => q.modeId === 'flags')).toBe(true)
  })
  test("today's ten moves one known flag on to typing", () => {
    const progress = Object.fromEntries(items.slice(0, 8).map((i) => [`g/flags/${i.id}`, known(0)]))
    const r = todayRound({ ...base, modes, progress, rng: seededRng(1), region: 'B' })
    expect(r.filter((q) => q.modeId === 'type')).toHaveLength(1)
  })
  test('choosing typing yourself always works', () => expect(buildRound({ ...base, modes: ['type'], progress: {}, rng: seededRng(1) })).toHaveLength(10))
})

describe('a missed question comes back', () => {
  const asks = items.slice(0, 10).map((item) => ({ item, modeId: 'flags' }))
  test('four questions later', () => {
    const r = requeue(asks, 1)
    expect(r).toHaveLength(11)
    expect(r[5]).toMatchObject({ item: asks[1].item, retry: 1, first: 1 })
  })
  test('at the end if the round is nearly over', () => expect(requeue(asks, 9)[10].item.id).toBe('c9'))
  test('twice at most', () => {
    const a = requeue(asks, 9), b = requeue(a, 10)
    expect(b).toHaveLength(12)
    expect(b[11]).toMatchObject({ retry: 2, first: 9 })
    expect(requeue(b, 11)).toHaveLength(12)
  })
})

test('week runs Monday to Sunday and marks played days', () => {
  const fri = new Date(2026, 11, 25, 9), w = weekOf(['2026-12-21', '2026-12-25', '2026-12-13'], fri)
  expect(w.map((d) => d.name).join(' ')).toBe('Mon Tue Wed Thu Fri Sat Sun')
  expect(w.map((d) => d.played)).toEqual([true, false, false, false, true, false, false])
  expect(w.findIndex((d) => d.today)).toBe(4)
  expect(dayKey(fri)).toBe('2026-12-25')
})
