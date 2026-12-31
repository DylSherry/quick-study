import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { notes } from '../../src/core/notes'
import countries from '../../public/topics/geography/countries.json'
import places from '../../src/globe/places.json'

const read = (f: string) => notes(readFileSync(`src/data/${f}.txt`, 'utf8')), ids = countries.map((c) => c.id)
describe('country notes', () => {
  it('has one short fact for every country, and none for anything else', () => {
    const f = read('country-facts')
    expect(Object.keys(f).sort()).toEqual([...ids].sort())
    for (const [id, t] of Object.entries(f)) { expect(t.length, id).toBeLessThanOrEqual(76); expect(t, id).not.toMatch(/[.!]$/) }
  })
  it('explains the capitals that need it', () => {
    const c = read('capital-notes')
    expect(c.za).toContain('Cape Town'); expect(c.bo).toContain('La Paz')
    expect(Object.keys(c).filter((k) => !ids.includes(k))).toEqual([])
  })
  it('has the capital Equatorial Guinea moved to in 2026', () => {
    for (const l of [countries, places]) expect((l as { id: string; capital?: string }[]).find((x) => x.id === 'gq')!.capital).toBe('Ciudad de la Paz')
  })
})
