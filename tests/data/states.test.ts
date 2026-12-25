import { readFileSync, existsSync } from 'node:fs'
import { test, expect } from 'vitest'
import { quizFlag } from '../../src/core/quizFlags'
import { tally } from '../../src/core/knowledge'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { winsOf, STATE_COUNTS } from '../../src/core/wins'
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
const states = json('public/topics/us/states.json'), countries = json('public/topics/geography/countries.json'), map = json('src/globe/us.json')

test('fifty states, each on the map with a region', () => {
  expect(states).toHaveLength(50)
  expect(new Set(states.map((s: any) => s.name)).size).toBe(50)
  for (const s of states) expect(map.find((p: any) => p.id === s.id)?.center).toHaveLength(2)
})
test('states and countries share no ids, so neither can turn up in the other', () => {
  const c = new Set(countries.map((x: any) => x.id))
  expect(states.filter((s: any) => c.has(s.id))).toEqual([])
  expect(countries.some((x: any) => String(x.id).startsWith('us-'))).toBe(false)
})
test('finding states adds nothing to your world', () => {
  const p = { 'us/find/us-georgia': recordAnswer(NEW_ITEM, true, 1e12) }
  expect(tally(p, 'geography', ['flags', 'type', 'capitals', 'find'], countries.map((c: any) => c.id), 1e12).have).toBe(0)
  expect(tally(p, 'us', ['find'], states.map((s: any) => s.id), 1e12).have).toBe(1)
})
test('states have their own milestones', () => {
  const west = states.filter((s: any) => s.group === 'West').map((s: any) => s.id)
  expect(winsOf(states, new Set(west), STATE_COUNTS)).toEqual(['West', '10'])
})
test('flags that spell their own name are shown without it, all others untouched', () => {
  for (const c of countries) {
    const f = quizFlag(c.id, c.flag)
    expect(existsSync(`public${f}`)).toBe(true)
    expect(f !== c.flag).toBe(['py', 'sv', 'ni', 'do', 'bo'].includes(c.id))
  }
})
