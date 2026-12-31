import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { fame, famous } from '../../src/core/fame'
import { buildRound, todayRound, weave, requeue } from '../../src/core/round'
import { pack, unpack, parse, KEEP } from '../../src/core/paused'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { seededRng } from '../../src/core/questions'
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
const cs = json('public/topics/geography/countries.json'), us = json('public/topics/us/states.json'), W = ['flags', 'type', 'capitals', 'find', 'outlines']
const t0 = new Date(2026, 5, 1, 12).getTime(), hit = recordAnswer(NEW_ITEM, true, t0)
const o = (over: any = {}) => ({ items: cs, topic: 'geography', modes: W, progress: {}, now: t0, n: 10, rng: seededRng(3), region: 'Africa', ...over })

describe('well-known ones first', () => {
  test('every id on the list is real, and every continent has plenty to start with', () => {
    const all = new Set([...cs, ...us].map((c: any) => c.id)); expect(famous.filter((i) => !all.has(i))).toEqual([])
    for (const g of ['Africa', 'Europe', 'Asia', 'Americas']) expect(cs.filter((c: any) => c.group === g && fame(c.id) === 1).length, g).toBeGreaterThanOrEqual(10)
  })
  test('a first round in any continent is ten well-known flags', () => {
    for (const region of ['Africa', 'Europe', 'Asia', 'Americas']) for (let s = 0; s < 15; s++) for (const a of todayRound(o({ region, rng: seededRng(s) }))) { expect(a.item.group).toBe(region); expect(fame(a.item.id), a.item.id).toBe(1); expect(a.modeId).toBe('flags') }
    for (let s = 0; s < 15; s++) for (const a of buildRound(o({ modes: ['capitals'], rng: seededRng(s) }))) expect(fame(a.item.id)).toBe(1)
    for (const a of todayRound(o({ items: us, topic: 'us', modes: ['find'], region: 'West' }))) expect(a.item.group).toBe('West')
  })
  test('once you have some flags, new questions are split between new countries and harder ones on those you know', () => {
    const known = cs.filter((c: any) => c.group === 'Africa' && fame(c.id) === 1).slice(0, 10).map((c: any) => c.id), p = Object.fromEntries(known.map((i: string) => [`geography/flags/${i}`, { ...hit, last: t0, lastRight: t0 }]))
    for (let s = 0; s < 15; s++) { const r = todayRound(o({ progress: p, rng: seededRng(s) })), harder = r.filter((a) => known.includes(a.item.id)); expect(harder.length).toBeGreaterThanOrEqual(3); expect(harder.length).toBeLessThanOrEqual(6); for (const a of harder) expect(['capitals', 'find']).toContain(a.modeId); for (const a of r) if (!known.includes(a.item.id)) expect(a.modeId).toBe('flags') }
  })
})
describe('picking up where you left off', () => {
  test('a round comes back exactly, cards and retries included', () => {
    let asks = weave(buildRound(o()), () => true, seededRng(1)); asks = requeue(asks, asks.findIndex((a) => !a.meet))
    expect(unpack(pack(JSON.parse(JSON.stringify(asks))), cs, W)).toEqual(asks)
  })
  test('nothing comes back if a question is gone, it is too old, or the save is damaged', () => {
    expect(unpack([['zz', 'flags', 0, -1]], cs, W)).toBeNull(); expect(unpack([['fr', 'gone', 0, -1]], cs, W)).toBeNull()
    const p = { kind: 'round', topic: 'geography', asks: [['fr', 'flags', 0, -1]], at: 0, when: t0 }
    expect(parse(JSON.stringify(p), t0 + 1000)).toEqual(p); expect(parse(JSON.stringify(p), t0 + KEEP + 1)).toBeNull(); expect(parse('{"kind":', t0)).toBeNull(); expect(parse(null, t0)).toBeNull(); expect(parse(JSON.stringify({ ...p, at: 1 }), t0)).toBeNull()
  })
})
