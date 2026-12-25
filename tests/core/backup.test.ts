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
test('sprint bests are saved, and restoring keeps the higher score', () => {
  const s = { progress: { a: p(1) }, days: [], sprint: { 'flags/World': 21, 'capitals/Africa': 9 } }
  expect(unpack(pack(s, new Date()))).toEqual(s)
  expect(combine(s, { progress: {}, days: [], sprint: { 'flags/World': 14, 'capitals/Africa': 12, 'flags/Asia': 5 } }).sprint).toEqual({ 'flags/World': 21, 'capitals/Africa': 12, 'flags/Asia': 5 })
})
test('a backup from before sprints existed restores and keeps your bests', () => {
  const old = unpack(JSON.stringify({ app: 'quick-study', version: 2, progress: { a: p(1) }, days: [] }))
  expect(combine({ progress: {}, days: [], sprint: { 'flags/World': 7 } }, old).sprint).toEqual({ 'flags/World': 7 })
})
test('damaged sprint scores are dropped', () => {
  expect(unpack(JSON.stringify({ app: 'quick-study', version: 2, progress: { a: p(1) }, days: [], sprint: { x: 'lots', y: -3, z: 2.5, 'flags/World': 4 } })).sprint).toEqual({ 'flags/World': 4 })
})
