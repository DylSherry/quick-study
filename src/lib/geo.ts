import { feature } from 'topojson-client'
import type { GeoFeature, SmallPoint } from '../core/globeHit'
import type { Item } from '../core/questions'

let cache: Promise<GeoFeature[]> | null = null

export function loadWorld(): Promise<GeoFeature[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}topics/geography/world.json`)
    .then((r) => r.json())
    .then((w) => (feature(w, w.objects.countries) as any).features as GeoFeature[])
  return cache
}

export const smallPoints = (items: Item[]): SmallPoint[] =>
  items.filter((c) => c.small).map((c) => ({ id: c.id, lonLat: c.center as [number, number] }))
