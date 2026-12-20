import { describe, test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { hitTest } from '../../src/core/globeHit'

const world = JSON.parse(readFileSync('public/topics/geography/world.json', 'utf8'))
const countries = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const features = (feature(world, world.objects.countries) as any).features.filter((f: any) => f.properties.cid)
const points = countries.filter((c: any) => c.small).map((c: any) => ({ id: c.id, lonLat: c.center }))

describe('hitTest', () => {
  test('point inside France returns fr', () => {
    expect(hitTest([2.35, 46.5], features, points, 1.5)).toBe('fr')
  })

  test('tap near Vatican centre returns va (small country)', () => {
    const va = countries.find((c: any) => c.id === 'va').center
    expect(hitTest([va[0] + 0.4, va[1] + 0.2], features, points, 1.5)).toBe('va')
  })

  test('tap near Tuvalu in open ocean returns tv', () => {
    expect(hitTest([179.5, -8.3], features, points, 1.5)).toBe('tv')
  })

  test('far ocean returns null', () => {
    expect(hitTest([-30, -40], features, points, 1.5)).toBeNull()
  })
})
