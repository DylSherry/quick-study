import { describe, test, expect } from 'vitest'
import { NEW_ITEM, recordAnswer, currentMastery, averageMastery } from '../../src/core/mastery'

const DAY = 86_400_000
const t0 = Date.UTC(2026, 0, 1)

describe('mastery', () => {
  test('new item has mastery 0', () => {
    expect(currentMastery(NEW_ITEM, t0)).toBe(0)
  })

  test('correct answer raises strength', () => {
    const p = recordAnswer(NEW_ITEM, true, t0)
    expect(currentMastery(p, t0)).toBeGreaterThan(0)
  })

  test('wrong answer lowers strength, never below 0', () => {
    const good = recordAnswer(recordAnswer(NEW_ITEM, true, t0), true, t0)
    const bad = recordAnswer(good, false, t0)
    expect(bad.strength).toBeLessThan(good.strength)
    expect(recordAnswer(NEW_ITEM, false, t0).strength).toBe(0)
  })

  test('strength caps at 1', () => {
    let p = NEW_ITEM
    for (let i = 0; i < 50; i++) p = recordAnswer(p, true, t0)
    expect(p.strength).toBeLessThanOrEqual(1)
  })

  test('mastery decays over time', () => {
    const p = recordAnswer(NEW_ITEM, true, t0)
    expect(currentMastery(p, t0 + 30 * DAY)).toBeLessThan(currentMastery(p, t0))
  })

  test('repeated correct answers slow decay', () => {
    const once = recordAnswer(NEW_ITEM, true, t0)
    const twice = recordAnswer(once, true, t0)
    expect(twice.stabilityDays).toBeGreaterThan(once.stabilityDays)
  })

  test('clock going backwards does not inflate mastery', () => {
    const p = recordAnswer(NEW_ITEM, true, t0)
    const m = currentMastery(p, t0 - 10 * DAY)
    expect(m).toBe(currentMastery(p, t0))
    expect(m).toBeLessThanOrEqual(1)
  })

  test('10 years later mastery is finite and >= 0', () => {
    const p = recordAnswer(NEW_ITEM, true, t0)
    const m = currentMastery(p, t0 + 3650 * DAY)
    expect(Number.isFinite(m)).toBe(true)
    expect(m).toBeGreaterThanOrEqual(0)
  })

  test('averageMastery counts unseen as 0', () => {
    const p = recordAnswer(NEW_ITEM, true, t0)
    expect(averageMastery([p, NEW_ITEM], t0)).toBeCloseTo(currentMastery(p, t0) / 2)
    expect(averageMastery([], t0)).toBe(0)
  })
})

import { isFading } from '../../src/core/mastery'
describe('isFading', () => {
  test('unseen items are not fading', () => {
    expect(isFading(NEW_ITEM, t0)).toBe(false)
  })
  test('a learned item fades after a long gap', () => {
    let p = NEW_ITEM
    for (let i = 0; i < 3; i++) p = recordAnswer(p, true, t0)
    expect(isFading(p, t0)).toBe(false)
    expect(isFading(p, t0 + 60 * DAY)).toBe(true)
  })
  test('never-correct items are weak, not fading', () => {
    expect(isFading(recordAnswer(NEW_ITEM, false, t0), t0 + 60 * DAY)).toBe(false)
  })
})
