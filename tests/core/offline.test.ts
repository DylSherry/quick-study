import { describe, test, expect } from 'vitest'
import { saveAll } from '../../src/core/offline'
const urls = Array.from({ length: 60 }, (_, i) => `f${i}`)
const tick = () => new Promise((r) => setTimeout(r, 1))

describe('saving the app for offline use', () => {
  test('saves everything, many at a time but not too many', async () => {
    const got = new Set<string>(); let live = 0, peak = 0
    const left = await saveAll(urls, { has: async () => false, save: async (u) => { peak = Math.max(peak, ++live); await tick(); live--; got.add(u) }, lanes: 12, wait: 0 })
    expect(left).toEqual([]); expect(got.size).toBe(60)
    expect(peak).toBeGreaterThan(6); expect(peak).toBeLessThanOrEqual(12)
  })
  test('carries on where it stopped', async () => {
    const asked: string[] = []
    await saveAll(urls, { has: async (u) => Number(u.slice(1)) < 50, save: async (u) => { asked.push(u) }, wait: 0 })
    expect(asked).toHaveLength(10)
  })
  test('tries a failed file again', async () => {
    const tries: Record<string, number> = {}
    const left = await saveAll(urls, { has: async () => false, save: async (u) => { tries[u] = (tries[u] ?? 0) + 1; if (u === 'f3' && tries[u] < 3) throw new Error('lost') }, wait: 0 })
    expect(left).toEqual([]); expect(tries.f3).toBe(3)
  })
  test('one bad file does not stop the rest, and is reported', async () => {
    const got: string[] = []
    expect(await saveAll(urls, { has: async () => false, save: async (u) => { if (u === 'f0') throw new Error('gone'); got.push(u) }, wait: 0 })).toEqual(['f0'])
    expect(got).toHaveLength(59)
  })
})
