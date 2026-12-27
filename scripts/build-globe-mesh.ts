// Packs country outlines for the globe: public/topics/geography/globe.bin (gzipped) + src/globe/places.json
// Source: Natural Earth 50m via world-atlas (public domain). Run: npx tsx scripts/build-globe-mesh.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { feature, mesh } from 'topojson-client'
import { geoArea } from 'd3-geo'
import { presimplify, simplify } from 'topojson-simplify'
import { decode, buildMesh, placeAt } from '../src/globe/mesh'
import { addShape, centre, encode, trace, type Shape } from './outline'

const raw = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'))
// Drop bends smaller than DETAIL square degrees (about 7 km across): invisible even at full zoom.
const DETAIL = Number(process.env.DETAIL ?? 0.002)
const w: any = simplify(presimplify(raw), DETAIL)
const countries = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const obj = w.objects.countries
const byNum = new Map(countries.filter((c: any) => c.numeric).map((c: any) => [c.numeric, c.id]))

const shapes: Shape[] = []

// Places: the 197 quiz countries first (same order as countries.json), then other land.
const places: any[] = countries.map((c: any) => ({ id: c.id, name: c.name, capital: c.capital, group: c.group, flag: c.flag, center: c.center, dot: !!c.small }))
const slot = new Map(places.map((p, i) => [p.id, i]))
const found = new Set<string>()
for (const g of obj.geometries) {
  const id: any = g.id ? byNum.get(String(g.id)) : g.properties.name === 'Kosovo' ? 'xk' : undefined
  let i = id !== undefined ? slot.get(id)! : -1
  if (i < 0) { i = places.length; places.push({ id: null, name: g.properties.name }) } else found.add(id)
  const f: any = feature(w, g)
  if (i < countries.length) places[i].wide = Math.max(places[i].wide ?? 0, +((Math.sqrt(geoArea(f)) * 180) / Math.PI).toFixed(1)) // rough width in degrees
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  for (const coordinates of polys) addShape(shapes, trace({ type: 'Polygon', coordinates }), i)
}
if (places.length > 256) throw new Error('too many places for an 8-bit id')
console.log('no shape (dot only):', countries.filter((c: any) => !found.has(c.id)).map((c: any) => c.id).join(','))

centre(places, shapes)

// Borders between countries only. Coastlines stay clean colour edges.
const borders = trace(mesh(w, obj, (a: any, b: any) => a !== b)).filter((l) => l.length > 1)

const { data, gz } = encode(shapes, borders)
mkdirSync('src/globe', { recursive: true })
writeFileSync('public/topics/geography/globe.bin', gz)
writeFileSync('src/globe/places.json', JSON.stringify(places))

const t0 = performance.now()
const m = buildMesh(decode(data))
console.log({ places: places.length, tris: m.index.length / 3, verts: m.ids.length, segs: m.segs.length / 6, buildMs: Math.round(performance.now() - t0), kb: gz.length >> 10 })
// Sanity: known cities land in the right country.
for (const [lon, lat, want] of [[2.35, 48.86, 'fr'], [18.6, -33.8, 'za'], [28.5, -29.5, 'ls'], [37.6, 55.75, 'ru'], [-175, 66.5, 'ru'], [-76.5, -10, 'pe'], [134, -25, 'au'], [20.9, 42.6, 'xk']] as const) {
  const got = places[placeAt(m, lon, lat)]?.id
  if (got !== want) throw new Error(`${lon},${lat}: wanted ${want}, got ${got}`)
}
if (placeAt(m, -30, -40) !== -1) throw new Error('sea should be empty')
console.log('city checks ok')
