import { describe, test, expect } from 'vitest'
import { levelOf, placeLevel } from '../../src/core/knowledge'
import { NEW_ITEM, recordAnswer, type ItemProgress } from '../../src/core/mastery'
import { winsOf } from '../../src/core/wins'
const DAY = 86_400_000, t0 = new Date(2026, 0, 5, 12).getTime()

/** Reviews each time it falls due; returns the level after each right answer. */
function climb(n: number) {
  let p: ItemProgress = NEW_ITEM, t = t0
  const out: [number, number][] = []
  for (let i = 0; i < n; i++) { p = recordAnswer(p, true, t); out.push([Math.round((t - t0) / DAY), levelOf(p, t)]); t += p.gap * DAY }
  return { p, t, out }
}
describe('levels', () => {
  test('bronze on day two, silver within a week, gold in about a month', () => {
    const { out } = climb(6), first = (l: number) => out.find((o) => o[1] === l)![0]
    expect(out[0][1]).toBe(0)
    expect(first(1)).toBe(1)
    expect(first(2)).toBeLessThanOrEqual(7)
    expect(first(3)).toBeGreaterThan(20)
    expect(first(3)).toBeLessThan(35)
  })
  test('cramming earns nothing extra', () => {
    let p = NEW_ITEM
    for (let i = 0; i < 40; i++) p = recordAnswer(p, true, t0 + i * 60_000)
    expect(levelOf(p, t0 + DAY / 4)).toBe(0)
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
  test('the whole world', () => expect(winsOf(places, new Set(places.map((p) => p.id)))).toContain('World'))
})
