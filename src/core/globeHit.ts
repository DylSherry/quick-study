import { geoContains, geoDistance } from 'd3-geo'

export type GeoFeature = { type: 'Feature'; properties: { cid: string | null }; geometry: any }
export type SmallPoint = { id: string; lonLat: [number, number] }

const RAD = Math.PI / 180

/**
 * Which country is at lonLat? Small countries (drawn as dots) win when the tap is within
 * toleranceDeg of their centre, so microstates inside or near big shapes stay tappable.
 * Otherwise the polygon containing the point. Null for open ocean.
 */
export function hitTest(lonLat: [number, number], features: GeoFeature[], points: SmallPoint[], toleranceDeg: number): string | null {
  let best: string | null = null
  let bestD = toleranceDeg * RAD
  for (const p of points) {
    const d = geoDistance(lonLat, p.lonLat)
    if (d <= bestD) {
      bestD = d
      best = p.id
    }
  }
  if (best) return best
  for (const f of features) if (f.properties.cid && geoContains(f as any, lonLat)) return f.properties.cid
  return null
}
