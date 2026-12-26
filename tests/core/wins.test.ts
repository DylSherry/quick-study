import { describe, test, expect } from 'vitest'
import { levelOf, placeLevel } from '../../src/core/knowledge'
import { NEW_ITEM, recordAnswer, type ItemProgress } from '../../src/core/mastery'
import { winsOf, worthShowing } from '../../src/core/wins'
const DAY = 86_400_000, t0 = new Date(2026, 0, 5, 12).getTime()

/** Reviews each time it falls due; returns the level after each right answer. */
function climb(n: number) {
  let p: ItemProgress = NEW_ITEM, t = t0
  const out: [number, number][] = []
  for (let i = 0; i < n; i++) { p = recordAnswer(p, true, t); out.push([Math.round((t - t0) / DAY), levelOf(p, t)]); t += p.gap * DAY }
  return { p, t, out }
}
describe('levels', () => {
  test('bronze straight away, silver the next day, gold in about a month', () => {
    const { out } = climb(6), first = (l: number) => out.find((o) => o[1] === l)![0]
    expect(first(1)).toBe(0)
    expect(first(2)).toBe(1)
    expect(first(3)).toBeGreaterThan(20)
    expect(first(3)).toBeLessThan(35)
  })
  test('cramming stops at bronze', () => {
    let p = NEW_ITEM
    for (let i = 0; i < 40; i++) p = recordAnswer(p, true, t0 + i * 60_000)
    expect(levelOf(p, t0 + DAY / 4)).toBe(1)
  })
  test('a country is only gold once its flag, capital and place are all silver', () => {
    const { p } = climb(8), once = climb(1).p, twice = climb(2).p, M = ['flags', 'type', 'capitals', 'find'], at = (o: Record<string, ItemProgress>) => placeLevel(Object.fromEntries(Object.entries(o).map(([m, v]) => [`g/${m}/ke`, { ...v, last: t0 }])), 'g', M, 'ke', t0)
    expect(at({ flags: p, type: p })).toBe(2)
    expect(at({ flags: p, capitals: p })).toBe(2)
    expect(at({ flags: p, capitals: twice, find: once })).toBe(2)
    expect(at({ flags: twice, capitals: twice, find: twice })).toBe(3)
    expect(at({ capitals: once })).toBe(1)
    expect(at({})).toBe(0)
  })
  test('with only one thing to learn, gold means it has stuck for weeks', () => {
    const { p } = climb(8)
    expect(placeLevel({ 'us/find/tx': p }, 'us', ['find'], 'tx', p.last)).toBe(3)
    expect(placeLevel({ 'us/find/tx': climb(2).p }, 'us', ['find'], 'tx', climb(2).p.last)).toBe(2)
  })
  test('a forgotten country has no level, and the best mode counts', () => {
    const { p } = climb(3)
    expect(levelOf(p, t0 + 400 * DAY)).toBe(0)
    expect(placeLevel({ 'g/flags/ke': p }, 'g', ['flags', 'find'], 'ke', p.last)).toBe(2)
  })
})
describe('wins', () => {
  const places = [...Array(30)].map((_, i) => ({ id: `c${i}`, group: i < 3 ? 'Oceania' : 'Africa' }))
  test('finishing a continent, and round numbers', () => {
    expect(winsOf(places, new Set(['c0', 'c1']))).toEqual([])
    expect(winsOf(places, new Set(['c0', 'c1', 'c2']))).toEqual(['Oceania'])
    expect(winsOf(places, new Set(places.slice(0, 26).map((p) => p.id)))).toEqual(['Oceania', '25'])
  })
  test('several at once: only the biggest number is shown, and the whole world says it all', () => {
    expect(worthShowing(['Africa', '25', '50'])).toEqual(['Africa', '50'])
    expect(worthShowing(['Asia', '150', 'World'])).toEqual(['World'])
    expect(worthShowing([])).toEqual([])
  })
  test('the whole world', () => expect(winsOf(places, new Set(places.map((p) => p.id)))).toContain('World'))
})
