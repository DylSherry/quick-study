import { describe, expect, it } from 'vitest'
import { addTo, cleanLog, mergeLog, weekSum, type Log } from '../../src/core/log'

describe('weekly log', () => {
  it('counts right answers and new ones on the day', () => {
    let l: Log = {}
    l = addTo(l, '2026-12-31', true, true); l = addTo(l, '2026-12-31', false, false); l = addTo(l, '2026-12-31', true, false)
    expect(l).toEqual({ '2026-12-31': { right: 2, fresh: 1 } })
  })
  it('adds up Monday to Sunday, across a new year', () => {
    const l = { '2026-12-27': { right: 9, fresh: 9 }, '2026-12-28': { right: 3, fresh: 1 }, '2027-01-03': { right: 4, fresh: 2 }, '2027-01-04': { right: 7, fresh: 0 } }
    expect(weekSum(l, new Date(2027, 0, 1))).toEqual({ days: 2, right: 7, fresh: 3 })
    expect(weekSum(l, new Date(2027, 0, 5), 1)).toEqual({ days: 2, right: 7, fresh: 3 })
  })
  it('forgets days long gone', () => {
    let l: Log = {}
    for (let i = 0; i < 130; i++) l = addTo(l, new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), true, false)
    expect(Object.keys(l).length).toBe(120); expect(l['2026-01-01']).toBeUndefined()
  })
  it('survives nonsense, and merges without counting twice', () => {
    expect(cleanLog({ x: 1, '2026-01-01': { right: 'a' }, '2026-01-02': { right: 2, fresh: 0 } })).toEqual({ '2026-01-02': { right: 2, fresh: 0 } })
    expect(mergeLog({ a: { right: 5, fresh: 1 } }, { a: { right: 3, fresh: 1 }, b: { right: 1, fresh: 0 } })).toEqual({ a: { right: 5, fresh: 1 }, b: { right: 1, fresh: 0 } })
  })
})
