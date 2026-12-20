import { describe, test, expect } from 'vitest'
import { loadProgress, saveProgress, STORAGE_KEY, type Storage } from '../../src/core/progressStore'

function mem(initial?: string): Storage & { data: Map<string, string> } {
  const data = new Map<string, string>()
  if (initial !== undefined) data.set(STORAGE_KEY, initial)
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) }
}

const p = { strength: 0.5, stabilityDays: 2, lastSeen: 1000, seen: 1, correct: 1 }

describe('progressStore', () => {
  test('round-trips saved progress', () => {
    const s = mem()
    saveProgress(s, { 'geo/flags/fr': p })
    expect(loadProgress(s)).toEqual({ 'geo/flags/fr': p })
  })

  test('empty storage gives empty progress', () => {
    expect(loadProgress(mem())).toEqual({})
  })

  test('invalid JSON gives empty progress', () => {
    expect(loadProgress(mem('{not json'))).toEqual({})
  })

  test('wrong version or shape gives empty progress', () => {
    expect(loadProgress(mem(JSON.stringify({ version: 99, data: { a: p } })))).toEqual({})
    expect(loadProgress(mem(JSON.stringify([1, 2, 3])))).toEqual({})
    expect(loadProgress(mem('null'))).toEqual({})
  })

  test('drops entries with non-finite or missing numbers', () => {
    const raw = JSON.stringify({ version: 1, data: { good: p, bad: { ...p, strength: null }, worse: 'x' } })
    expect(loadProgress(mem(raw))).toEqual({ good: p })
  })
})
