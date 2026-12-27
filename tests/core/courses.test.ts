import { readFileSync } from 'node:fs'
import { describe, test, expect } from 'vitest'
import { WORLD_LESSONS as W, STATE_LESSONS as S } from '../../src/core/courses'
import { COURSES, order, nextLesson, comeback, learned, lessonKey, type Lesson } from '../../src/core/lessons'
import { NEW_ITEM, recordAnswer } from '../../src/core/mastery'
import { tally } from '../../src/core/knowledge'
import { seededRng } from '../../src/core/questions'
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
const places = [...json('src/globe/places.json'), ...json('src/globe/us.json')].filter((p: any) => p.id), by = new Map<string, any>(places.map((p: any) => [p.id, p])), facts = json('src/globe/facts.json')
const countries = json('public/topics/geography/countries.json'), states = json('public/topics/us/states.json')
const lon = (i: string) => by.get(i).center[0], lat = (i: string) => by.get(i).center[1], touch = (a: string, b: string) => facts[a].near.includes(b)
const find = (t: string) => [...W, ...S].find((l) => l.title === t)!, us = (s: string) => `us-${s}`
const rising = (v: number[]) => v.every((x, i) => !i || x > v[i - 1])
const t0 = new Date(2026, 5, 1, 12).getTime(), hit = recordAnswer(NEW_ITEM, true, t0), known = (ids: string[]) => Object.fromEntries(ids.map((i) => [lessonKey(i), hit]))

describe('coverage', () => {
  test.each([['countries', W, countries], ['states', S, states]] as [string, Lesson[], any[]][])('%s: all taught, three to five at a time, in the right part', (_, course, all) => {
    const ids = course.flatMap((l) => l.ids); expect([...new Set(ids)].sort()).toEqual(all.map((c) => c.id).sort())
    for (const l of course) { expect(l.ids.length, l.title).toBeGreaterThanOrEqual(3); expect(l.ids.length).toBeLessThanOrEqual(5); expect(l.clue.length).toBeLessThanOrEqual(56); for (const i of l.ids) expect(by.get(i).group, `${i} in ${l.title}`).toBe(l.part) }
    expect(new Set(course.map((l) => `${l.part}/${l.title}`)).size).toBe(course.length)
  })
})
describe('every clue about position is true', () => {
  // The ids in a lesson follow the order its clue describes, so the map itself can check them.
  const W2E: Record<string, string[] | null> = { 'The north coast': null, 'Below the north coast': null, 'Round the corner': null, 'Coast to coast': null, 'Above South Africa': null, 'The north': ['no', 'se', 'fi'], 'Iran to Pakistan': null, 'Top of South America': null, 'The chain': null, 'The northern islands': ['pw', 'fm', 'mh'] }
  const N2S: Record<string, string[] | null> = { 'The Baltic three': null, 'Down to Greece': null, 'Down the Gulf': null, 'East coast islands': null, 'The thin part': null, 'Small islands, top': null, 'The stack': null, 'The next stack': null }
  const pick = (t: string) => W.concat(S).filter((l) => l.title === t).find((l) => !/^Top to bottom: Canada/.test(l.clue))!
  test('west to east', () => { for (const l of W.concat(S)) if (/west to east/.test(l.clue)) expect(Object.keys(W2E), l.title).toContain(l.title); for (const [t, ids] of Object.entries(W2E)) { const l = pick(t); expect(rising((ids ?? l.ids).map(lon)), t).toBe(true) } })
  test('top to bottom', () => {
    for (const l of W.concat(S)) if (/top to bottom/i.test(l.clue) && !/Canada/.test(l.clue)) expect(Object.keys(N2S), l.title).toContain(l.title)
    for (const [t, ids] of Object.entries(N2S)) expect(rising((ids ?? pick(t).ids).map((i) => -lat(i))), t).toBe(true)
    expect(rising(['ca', 'us', 'mx'].map((i) => -lat(i)))).toBe(true)
    expect(rising(find('Up from Florida').ids.map(lat))).toBe(true)
    expect(['ee', 'lv', 'lt'].map((i) => by.get(i).name)).toEqual(['Estonia', 'Latvia', 'Lithuania'])
  })
  test('inside, between and touching', () => {
    expect(facts.gm.near).toEqual(['sn']); expect(facts.ls.near).toEqual(['za']); expect(facts.sm.near).toEqual(['it']); expect(facts.va.near).toEqual(['it'])
    for (const [m, ...o] of [['ad', 'es', 'fr'], ['lu', 'be', 'fr', 'de'], ['li', 'ch', 'at'], ['md', 'ro', 'ua'], ['jo', 'il', 'iq'], ['mn', 'ru', 'cn'], ['uy', 'br', 'ar']]) expect([...facts[m].near].filter((x: string) => o.includes(x)).sort(), m).toEqual([...o].sort())
    for (const m of ['gt', 'bz']) expect(touch(m, 'mx')).toBe(true)
    for (const m of ['np', 'bt', 'bd']) expect(touch(m, 'in')).toBe(true)
    for (const m of ['er', 'dj', 'so']) expect(touch('et', m)).toBe(true)
    expect(touch('ht', 'do') && touch('tg', 'bj') && touch('bj', 'ng') && touch('cz', 'sk') && touch('pa', 'co') && touch('hr', 'ba')).toBe(true)
    expect(facts[us('maine')].near).toEqual([us('new-hampshire')])
    for (const a of ['idaho', 'montana', 'wyoming']) for (const b of ['idaho', 'montana', 'wyoming']) if (a !== b) expect(touch(us(a), us(b))).toBe(true)
    for (const [a, b] of [['oklahoma', 'texas'], ['tennessee', 'mississippi'], ['tennessee', 'alabama'], ['massachusetts', 'connecticut'], ['massachusetts', 'rhode-island'], ['new-york', 'new-jersey'], ['new-york', 'pennsylvania']]) { expect(touch(us(a), us(b)), `${a} ${b}`).toBe(true); expect(lat(us(a)), `${a} above ${b}`).toBeGreaterThan(lat(us(b))) }
  })
  test('above, below and furthest', () => {
    expect(lat('pg')).toBeGreaterThan(lat('au')); expect(lat('ws')).toBeGreaterThan(lat('to')); expect(lat('tr')).toBeGreaterThan(lat('cy')); expect(lat('in')).toBeGreaterThan(lat('lk')); expect(lat('lk')).toBeGreaterThan(lat('mv')); expect(lat('my')).toBeGreaterThan(lat('sg'))
    const p = find('The peninsula').ids; expect(p.every((i) => i === 'mm' || lon(i) > lon('mm'))).toBe(true); expect(p.every((i) => i === 'vn' || lon(i) < lon('vn'))).toBe(true)
    for (const i of ['uz', 'tm', 'kg', 'tj']) expect(lat('kz')).toBeGreaterThan(lat(i))
    expect(lat('pl')).toBeGreaterThan(Math.max(lat('cz'), lat('sk'), lat('hu')))
  })
})
describe('taking them in order', () => {
  test('the continent you chose comes first, then the rest', () => {
    const o = order(W, 'Asia'); expect(W[o[0]].part).toBe('Asia'); expect([...o].sort((a, b) => a - b)).toEqual(W.map((_, i) => i)); expect(W[nextLesson({}, W, 'Europe')].part).toBe('Europe'); expect(nextLesson({}, W)).toBe(0)
    expect(nextLesson(known(countries.map((c: any) => c.id)), W, 'Asia')).toBe(-1)
  })
  test('older ones come from the same part only', () => { const p = known(countries.map((c: any) => c.id)), n = W.findIndex((l) => l.title === 'Arabia'); for (let s = 0; s < 20; s++) for (const id of comeback(n, p, t0, seededRng(s), 3, W)) { expect(by.get(id).group).toBe('Asia'); expect(W[n].ids).not.toContain(id) } })
  test('lessons add nothing to your world or your states, and courses stay apart', () => {
    const p = known(['fr', 'de', 'us-ohio', 'el-fe'])
    expect(tally(p, 'geography', ['flags', 'type', 'capitals', 'find', 'outlines'], ['fr', 'de'], t0).have).toBe(0); expect(tally(p, 'us', ['find'], ['us-ohio'], t0).have).toBe(0)
    expect([learned(p, COURSES.geography), learned(p, COURSES.us), learned(p, COURSES.elements)]).toEqual([2, 1, 1])
  })
})
