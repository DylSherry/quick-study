import { describe, test, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'

const built = existsSync('public/topics/birds/birds.json')

describe.skipIf(!built)('birds data (after scripts/build-birds.ts)', () => {
  const birds = built ? JSON.parse(readFileSync('public/topics/birds/birds.json', 'utf8')) : []

  test('has at least 40 species with unique ids', () => {
    expect(birds.length).toBeGreaterThanOrEqual(40)
    expect(new Set(birds.map((b: any) => b.id)).size).toBe(birds.length)
  })

  test('every photo exists and has credit, allowed licence and source url', () => {
    for (const b of birds) {
      expect(b.photos.length, b.id).toBeGreaterThan(0)
      for (const p of b.photos) {
        expect(existsSync(`public${p.file}`), p.file).toBe(true)
        expect(p.credit, p.file).toBeTruthy()
        expect(['CC0', 'CC-BY'], p.file).toContain(p.licence)
        expect(p.url, p.file).toMatch(/^https:\/\/www\.inaturalist\.org\/photos\/\d+$/)
      }
    }
  })
})

test('topic index lists only topics whose manifest exists', () => {
  const index: string[] = JSON.parse(readFileSync('public/topics/index.json', 'utf8'))
  expect(index).toContain('geography')
  for (const id of index) expect(existsSync(`public/topics/${id}/manifest.json`), id).toBe(true)
})
