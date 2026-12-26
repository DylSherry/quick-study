import { describe, test, expect } from 'vitest'
import { shouldRemind, ago } from '../../src/core/reminder'
import { homeRegion } from '../../src/core/start'

const base = { learned: 40, played: ['2026-12-01', '2026-12-20', '2026-12-26'], saved: '', later: '', today: '2026-12-26' }
describe('backup reminder', () => {
  test('asks once there is something worth losing', () => {
    expect(shouldRemind(base)).toBe(true)
    expect(shouldRemind({ ...base, learned: 14 })).toBe(false)
    expect(shouldRemind({ ...base, played: ['2026-12-26'] })).toBe(false)
  })
  test('stays quiet for two weeks after a backup, and if you have not played since', () => {
    expect(shouldRemind({ ...base, saved: '2026-12-13' })).toBe(false)
    expect(shouldRemind({ ...base, saved: '2026-12-12' })).toBe(true)
    expect(shouldRemind({ ...base, saved: '2026-12-01', played: ['2026-11-01', '2026-12-01'] })).toBe(false)
  })
  test('"not now" means a week', () => {
    expect(shouldRemind({ ...base, later: '2026-12-20' })).toBe(false)
    expect(shouldRemind({ ...base, later: '2026-12-19' })).toBe(true)
  })
  test('says how long ago', () => expect(['', '2026-12-26', '2026-12-25', '2026-12-16', '2026-12-05'].map((d) => ago(d, '2026-12-26'))).toEqual(['Only on this phone so far', 'Last saved today', 'Last saved yesterday', 'Last saved 10 days ago', 'Last saved 3 weeks ago']))
})
test('starts you in your own part of the world', () => {
  expect(['Africa/Johannesburg', 'Europe/London', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland', 'UTC', ''].map(homeRegion)).toEqual(['Africa', 'Europe', 'Americas', 'Asia', 'Oceania', 'Oceania', 'Africa', 'Africa'])
})
