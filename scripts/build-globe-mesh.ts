// Packs country outlines for the globe: public/topics/geography/globe.bin (gzipped) + src/globe/places.json
// Source: Natural Earth 50m via world-atlas (public domain). Run: npx tsx scripts/build-globe-mesh.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { feature, mesh } from 'topojson-client'
import { geoArea, geoEquirectangular, geoPath } from 'd3-geo'
import { presimplify, simplify } from 'topojson-simplify'
import { decode, buildMesh, placeAt, Q } from '../src/globe/mesh'

type P = [number, number]
const raw = JSON.parse(readFileSync('node_modules/world-atlas/countries-50m.json', 'utf8'))
// Drop bends smaller than DETAIL square degrees (about 7 km across): invisible even at full zoom.
const DETAIL = Number(process.env.DETAIL ?? 0.002)
const w: any = simplify(presimplify(raw), DETAIL)
const countries = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const obj = w.objects.countries
const byNum = new Map(countries.filter((c: any) => c.numeric).map((c: any) => [c.numeric, c.id]))

// Flat lon/lat projection. d3 cuts shapes cleanly at the date line and poles for us.
const proj = geoEquirectangular().scale(180 / Math.PI).translate([0, 0]).precision(0)
function trace(geo: any): P[][] {
  const out: P[][] = []
  let cur: P[] = []
  const ctx: any = {
    moveTo: (x: number, y: number) => { cur = [[x, -y]]; out.push(cur) },
    lineTo: (x: number, y: number) => { cur.push([x, -y]) },
    closePath() {}, arc() {},
  }
  geoPath(proj, ctx)(geo)
  return out
}
const area = (r: P[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2
const inside = (p: P, r: P[]) => {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c
  return c
}

const shapes: { place: number; rings: P[][] }[] = []
function addShape(rings: P[][], place: number) {
  const outer = rings.filter((r) => Math.abs(area(r)) > 1e-7).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))
  const groups: P[][][] = []
  for (const r of outer) {
    const host = groups.find((g) => inside(r[0], g[0]) && inside(r[r.length >> 1], g[0]))
    if (host) host.push(r); else groups.push([r])
  }
  for (const g of groups) shapes.push({ place, rings: g })
}

// Places: the 197 quiz countries first (same order as countries.json), then other land.
const places: any[] = countries.map((c: any) => ({ id: c.id, name: c.name, capital: c.capital, group: c.group, flag: c.flag, center: c.center, dot: !!c.small }))
const slot = new Map(places.map((p, i) => [p.id, i]))
const found = new Set<string>()
for (const g of obj.geometries) {
  const id: any = g.id ? byNum.get(String(g.id)) : g.properties.name === 'Kosovo' ? 'xk' : undefined
  let i = id !== undefined ? slot.get(id)! : -1
  if (i < 0) { i = places.length; places.push({ id: null, name: g.properties.name }) } else found.add(id)
  const f: any = feature(w, g)
  if (i < countries.length) places[i].wide = +((Math.sqrt(geoArea(f)) * 180) / Math.PI).toFixed(1) // rough width in degrees
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  for (const coordinates of polys) addShape(trace({ type: 'Polygon', coordinates }), i)
}
if (places.length > 256) throw new Error('too many places for an 8-bit id')
console.log('no shape (dot only):', countries.filter((c: any) => !found.has(c.id)).map((c: any) => c.id).join(','))

// Centre = the roomiest point inside the country's biggest piece, so flying there always lands on it.
const isle = (g: { rings: P[][] }) => Math.abs(area(g.rings[0])) * Math.cos((g.rings[0][0][1] * Math.PI) / 180)
places.forEach((p, i) => {
  const own = shapes.filter((s) => s.place === i).sort((a, b) => isle(b) - isle(a))[0]
  if (!p.id || !own) return
  const [r] = own.rings, xs = r.map((q) => q[0]), ys = r.map((q) => q[1])
  let [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const kx = Math.cos((((y0 + y1) / 2) * Math.PI) / 180)
  const room = (q: P) => {
    if (!inside(q, r) || own.rings.slice(1).some((h) => inside(q, h))) return -1
    let best = Infinity
    for (const ring of own.rings) for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
      const ax = (ring[a][0] - q[0]) * kx, ay = ring[a][1] - q[1], dx = (ring[b][0] - ring[a][0]) * kx, dy = ring[b][1] - ring[a][1]
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy))
    }
    return best
  }
  let top: P = r[0], score = -1
  for (let pass = 0; pass < 3; pass++) {
    for (let a = 0; a <= 24; a++) for (let b = 0; b <= 24; b++) {
      const q: P = [x0 + ((x1 - x0) * a) / 24, y0 + ((y1 - y0) * b) / 24], s = room(q)
      if (s > score) { score = s; top = q }
    }
    const w = (x1 - x0) / 16, h = (y1 - y0) / 16
    ;[x0, x1, y0, y1] = [top[0] - w, top[0] + w, top[1] - h, top[1] + h]
  }
  p.center = top.map((n) => Math.round(n * 1000) / 1000)
})

// Borders between countries only. Coastlines stay clean colour edges.
const borders = trace(mesh(w, obj, (a: any, b: any) => a !== b)).filter((l) => l.length > 1)

const out: number[] = [shapes.length, borders.length]
for (const s of shapes) out.push(s.place, s.rings.length, ...s.rings.map((r) => r.length))
for (const b of borders) out.push(b.length)
let x = 0, y = 0
for (const [lon, lat] of [...shapes.flatMap((s) => s.rings.flat()), ...borders.flat()]) {
  const nx = Math.round(lon * Q), ny = Math.round(lat * Q)
  out.push(nx - x, ny - y); x = nx; y = ny
}
const data = Int16Array.from(out)
const gz = gzipSync(Buffer.from(data.buffer), { level: 9 })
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
