import { describe, test, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { feature } from 'topojson-client'

const countries = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const manifest = JSON.parse(readFileSync('public/topics/geography/manifest.json', 'utf8'))
const world = JSON.parse(readFileSync('public/topics/geography/world.json', 'utf8'))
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

  test('every country is either a map shape or a small-country point', () => {
    const fc = feature(world, world.objects.countries) as any
    const shapeIds = new Set(fc.features.map((f: any) => f.properties.cid))
    for (const c of countries) expect(shapeIds.has(c.id) || c.small === true, c.id).toBe(true)
  })

  test("Côte d'Ivoire accepts Ivory Coast", () => {
    expect(countries.find((c: any) => c.id === 'ci').altNames).toContain('Ivory Coast')
  })

  test('manifest lists the four geography modes', () => {
    expect(manifest.modes.map((m: any) => m.id)).toEqual(['learn', 'find', 'flags', 'capitals'])
  })
})
