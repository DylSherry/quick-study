import { describe, test, expect } from 'vitest'
import { NEW_ITEM, recordAnswer, type ItemProgress } from '../../src/core/mastery'
import { itemState, isDue } from '../../src/core/knowledge'

const HOUR = 3_600_000, DAY = 24 * HOUR
const t0 = new Date(2026, 0, 5, 12).getTime()
const right = (p: ItemProgress, t: number) => recordAnswer(p, true, t)
const wrong = (p: ItemProgress, t: number) => recordAnswer(p, false, t)
const once = right(NEW_ITEM, t0)
const known = right(once, t0 + DAY)

describe('learning a country', () => {
  test('one right answer is a start', () => expect(itemState(once, t0)).toBe('learning'))
  test('ten right answers in one day are still only a start', () => {
    let p = NEW_ITEM
    for (let i = 0; i < 10; i++) p = right(p, t0 + i * 60_000)
    expect(itemState(p, t0 + HOUR)).toBe('learning')
  })
  test('right again the next day makes it known', () => expect(itemState(known, t0 + DAY)).toBe('known'))
  test('either side of midnight is not two days', () => {
    const late = new Date(2026, 0, 5, 23, 55).getTime()
    expect(itemState(right(right(NEW_ITEM, late), late + 10 * 60_000), late + HOUR)).toBe('learning')
  })
})

describe('forgetting', () => {
  test('a first right answer stays bright for three days, fades, then is lost', () => {
    expect(itemState(once, t0 + 2 * DAY)).toBe('learning')
    expect(itemState(once, t0 + 4 * DAY)).toBe('fading')
    expect(itemState(once, t0 + 11 * DAY)).toBe('lost')
  })
  test('known fades, then is lost', () => {
    expect(itemState(known, t0 + 3 * DAY)).toBe('known')
    expect(itemState(known, t0 + 5 * DAY)).toBe('fading')
    expect(itemState(known, t0 + 40 * DAY)).toBe('lost')
  })
  test('a well-timed review lasts longer than cramming the same number of answers', () => {
    const spaced = right(known, t0 + 5 * DAY)
    let crammed = known
    for (let i = 1; i < 9; i++) crammed = right(crammed, t0 + DAY + i * 60_000)
    expect(crammed.gap).toBe(known.gap)
    expect(spaced.gap).toBeGreaterThan(known.gap * 2)
  })
  test('remembering after a very long break brings it straight back', () => {
    expect(itemState(right(known, t0 + 60 * DAY), t0 + 60 * DAY)).toBe('known')
  })
  test('gaps stop growing at half a year', () => {
    let p = known, t = t0 + DAY
    for (let i = 0; i < 20; i++) { t += p.gap * DAY; p = right(p, t) }
    expect(p.gap).toBe(180)
  })
})

describe('mistakes', () => {
  test('missing a new one leaves it unlearned', () => expect(itemState(wrong(NEW_ITEM, t0), t0)).toBe('lost'))
  test('missing a known one sends it back a step, and fixing it the same day does not undo that', () => {
    const slip = wrong(known, t0 + 2 * DAY)
    expect(itemState(slip, t0 + 2 * DAY)).toBe('learning')
    expect(itemState(right(slip, t0 + 2 * DAY + 60_000), t0 + 2 * DAY + HOUR)).toBe('learning')
    expect(itemState(right(slip, t0 + 3 * DAY), t0 + 3 * DAY)).toBe('known')
  })
})

test('due: learning from the next day, fading and lost always, fresh never', () => {
  expect(isDue(once, t0 + HOUR)).toBe(false)
  expect(isDue(once, t0 + DAY)).toBe(true)
  expect(isDue(known, t0 + 2 * DAY)).toBe(false)
  expect(isDue(known, t0 + 5 * DAY)).toBe(true)
  expect(isDue(undefined, t0)).toBe(false)
})

test('a clock set backwards breaks nothing', () => {
  expect(itemState(known, t0 - 10 * DAY)).toBe('known')
  expect(Number.isFinite(right(known, t0 - 10 * DAY).gap)).toBe(true)
})
