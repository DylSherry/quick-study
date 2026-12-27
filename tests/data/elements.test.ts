import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { tally, placeLevel } from '../../src/core/knowledge'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { todayRound, buildRound, refreshRound } from '../../src/core/round'
import { seededRng } from '../../src/core/questions'
import { judge } from '../../src/core/typing'
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
const els = json('public/topics/elements/elements.json'), countries = json('public/topics/geography/countries.json')
const MODES = ['symbols', 'type', 'find'], DAY = 864e5, t0 = new Date(2026, 5, 1, 12).getTime()
const right = (n: number) => { let p = NEW_ITEM, t = t0; for (let i = 0; i < n; i++, t += DAY) p = recordAnswer(p, true, t); return p }
const round = (progress: any, over: any = {}) => ({ items: els, topic: 'elements', modes: MODES, progress, now: t0, n: 10, rng: seededRng(5), region: '', ...over })

describe('the table', () => {
  test('118 elements, no two in the same spot, none sharing an id with a country', () => {
    expect(els).toHaveLength(118)
    for (const k of ['id', 'name', 'symbol', 'number']) expect(new Set(els.map((e: any) => e[k])).size).toBe(118)
    expect(new Set(els.map((e: any) => e.center.join())).size).toBe(118)
    const c = new Set(countries.map((x: any) => x.id)); expect(els.some((e: any) => c.has(e.id))).toBe(false)
  })
  test('notes are short enough for one or two lines', () => { for (const e of els) { expect(e.note.length).toBeGreaterThan(4); expect(e.note.length).toBeLessThanOrEqual(42) } })
  test('a small slip is forgiven, another element is not', () => {
    const e = (n: string) => els.find((x: any) => x.name === n)
    expect(judge('aluminum', e('Aluminium'), els).kind).toBe('right')
    expect(judge('potasium', e('Potassium'), els).kind).toBe('typo')
    expect(judge('radon', e('Radium'), els).kind).toBe('other')
  })
})
describe('learning elements', () => {
  test('counts nothing in your world', () => {
    const p = { 'elements/symbols/el-fe': right(1) }
    expect(tally(p, 'geography', ['flags', 'type', 'capitals', 'find', 'outlines'], countries.map((c: any) => c.id), t0).have).toBe(0)
    expect(tally(p, 'elements', MODES, els.map((e: any) => e.id), t0).have).toBe(1)
  })
  test('starts with everyday elements and their symbols', () => {
    for (let s = 0; s < 20; s++) for (const r of [todayRound(round({}, { rng: seededRng(s) })), buildRound(round({}, { rng: seededRng(s) }))])
      for (const a of r) { expect((a.item as any).tier).toBe(1); expect(a.modeId).toBe('symbols') }
  })
  test('finding comes up once you have the symbol', () => {
    const p = Object.fromEntries(els.map((e: any) => [`elements/symbols/${e.id}`, right(1)]))
    expect(todayRound(round(p)).some((a) => a.modeId === 'find')).toBe(true)
  })
  test('gold needs both symbol and place', () => {
    const s = { 'elements/symbols/el-fe': right(2) }, now = t0 + DAY
    expect(placeLevel(s, 'elements', MODES, 'el-fe', now)).toBe(2)
    expect(placeLevel({ ...s, 'elements/find/el-fe': right(2) }, 'elements', MODES, 'el-fe', now)).toBe(3)
  })
})
describe('shapes', () => {
  const shapes = json('src/globe/shapes.json'), none = json('src/core/shapeless.json')
  const W = ['flags', 'type', 'capitals', 'find', 'outlines'], w = (over: any = {}) => round({}, { items: countries, topic: 'geography', modes: W, region: 'Africa', ...over })
  test('every country either has an outline or is listed as having none', () => {
    expect([...Object.keys(shapes), ...none].sort()).toEqual(countries.map((c: any) => c.id).sort())
    for (const d of Object.values(shapes) as string[]) expect(d).toMatch(/^M[\d.]+ [\d.]+l/)
  })
  test('a country with no outline is never asked for its shape', () => {
    for (let s = 0; s < 40; s++) for (const a of buildRound(w({ modes: ['outlines'], rng: seededRng(s) }))) expect(none).not.toContain(a.item.id)
  })
  test('in a mix, a shape waits until you can place the country', () => {
    for (let s = 0; s < 40; s++) expect(buildRound(w({ rng: seededRng(s) })).some((a) => a.modeId === 'outlines')).toBe(false)
    const p = Object.fromEntries(countries.flatMap((c: any) => ['flags', 'capitals', 'find'].map((m) => [`geography/${m}/${c.id}`, right(1)])))
    expect(buildRound(w({ progress: p })).some((a) => a.modeId === 'outlines')).toBe(true)
  })
  test('a shape counts as knowing the country, but gold stays flag, capital and place', () => {
    const now = t0 + DAY, sh = { 'geography/outlines/fr': right(1) }
    expect(placeLevel(sh, 'geography', W, 'fr', t0)).toBe(1)
    const three = Object.fromEntries(['flags', 'capitals', 'find'].map((m) => [`geography/${m}/fr`, right(2)]))
    expect(placeLevel(three, 'geography', W, 'fr', now)).toBe(3)
    expect(refreshRound(w({ progress: sh, now: t0 + 4 * DAY }))[0].modeId).toBe('outlines')
  })
})
