import { describe, test, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { decode, buildMesh, placeAt } from '../../src/globe/mesh'

const countries = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const manifest = JSON.parse(readFileSync('public/topics/geography/manifest.json', 'utf8'))
const places = JSON.parse(readFileSync('src/globe/places.json', 'utf8'))
const raw = gunzipSync(readFileSync('public/topics/geography/globe.bin'))
const mesh = buildMesh(decode(new Int16Array(new Uint8Array(raw).buffer)))
const GROUPS = ['Africa', 'Europe', 'Asia', 'Americas', 'Oceania']

describe('geography data', () => {
  test('has 197 countries (193 UN + tw, xk, ps, va)', () => {
    expect(countries).toHaveLength(197)
    for (const id of ['tw', 'xk', 'ps', 'va']) expect(countries.some((c: any) => c.id === id)).toBe(true)
  })

  test('ids are unique', () => {
    expect(new Set(countries.map((c: any) => c.id)).size).toBe(197)
  })

  test('every country has name, capital, valid group, flag file and centre', () => {
    for (const c of countries) {
      expect(c.name, c.id).toBeTruthy()
      expect(c.capital, c.id).toBeTruthy()
      expect(GROUPS, c.id).toContain(c.group)
      expect(existsSync(`public${c.flag}`), c.flag).toBe(true)
      expect(c.center, c.id).toHaveLength(2)
    }
  })

  test('the globe has every quiz country, and its centre point lands on it', () => {
    expect(places.filter((p: any) => p.id).map((p: any) => p.id)).toEqual(countries.map((c: any) => c.id))
    for (const p of places) if (p.id && !p.dot) expect(places[placeAt(mesh, p.center[0], p.center[1])]?.id, p.id).toBe(p.id)
    expect(places.find((p: any) => p.id === 'tv').dot).toBe(true)
  })

  test("Côte d'Ivoire accepts Ivory Coast", () => {
    expect(countries.find((c: any) => c.id === 'ci').altNames).toContain('Ivory Coast')
  })

  test('manifest lists the geography modes', () => {
    expect(manifest.modes.map((m: any) => m.id)).toEqual(['learn', 'find', 'flags', 'type', 'capitals', 'outlines'])
  })
})
