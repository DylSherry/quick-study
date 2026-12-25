import { test, expect } from 'vitest'
import { pack, unpack, combine } from '../../src/core/backup'
const p = (last: number) => ({ days: 2, gap: 3, last, lastRight: last, seen: 2, right: 2 })
test('a backup comes back exactly as saved', () => {
  const s = { progress: { 'g/flags/ke': p(5) }, days: ['2026-12-25'] }
  expect(unpack(pack(s, new Date()))).toEqual(s)
})
test('other files are refused with a clear message', () => {
  for (const t of ['hello', '{}', '[]', 'null', '{"app":"other"}']) expect(() => unpack(t)).toThrow("isn't a Quick Study backup")
  expect(() => unpack('{"app":"quick-study","version":2,"progress":{}}')).toThrow('empty')
})
test('restoring an old backup never overwrites newer progress', () => {
  expect(combine({ progress: { a: p(9) }, days: ['2026-12-25'] }, { progress: { a: p(1), b: p(1) }, days: ['2026-12-20'] })).toEqual({ progress: { a: p(9), b: p(1) }, days: ['2026-12-20', '2026-12-25'] })
})
