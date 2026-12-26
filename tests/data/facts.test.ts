import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { people } from '../../src/core/format'
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
const F = json('src/globe/facts.json') as Record<string, { pop: number; near: string[]; capital?: string }>
const countries = json('src/globe/places.json').filter((p: any) => p.id), states = json('src/globe/us.json').filter((p: any) => p.id)

test('every country and state has a population, and every state a capital', () => {
  for (const p of [...countries, ...states]) expect(F[p.id]?.pop, p.name).toBeGreaterThan(400)
  for (const s of states) expect(F[s.id].capital, s.name).toBeTruthy()
})
test('neighbours go both ways and never cross between countries and states', () => {
  for (const [id, f] of Object.entries(F)) for (const n of f.near) { expect(F[n].near, `${id} ${n}`).toContain(id); expect(n.startsWith('us-')).toBe(id.startsWith('us-')) }
})
test('known borders', () => {
  expect(F.za.near).toEqual(['bw', 'sz', 'ls', 'mz', 'na', 'zw'])
  expect(F.va.near).toEqual(['it'])
  expect(F.mg.near).toEqual([])
  expect(F.cn.near).toHaveLength(14)
  expect(F['us-hawaii'].near).toEqual([])
  expect(F['us-maine'].near).toEqual(['us-new-hampshire'])
  expect(F['us-missouri'].near).toHaveLength(8)
})
test('populations read easily', () => {
  expect([1_463_865_525, 1_000_000_000, 63_100_000, 5_249_000, 999_700, 644_663, 11_350, 825].map(people)).toEqual(['1.5 billion', '1 billion', '63 million', '5.2 million', '1 million', '640,000', '11,000', '800'])
})
