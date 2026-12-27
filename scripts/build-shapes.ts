// Country outlines for the shape quiz: src/globe/shapes.json (id -> SVG path in a 300 x 300 box) and
// src/core/shapeless.json (countries with no outline worth asking about).
// Source: Natural Earth 10m via world-atlas (public domain). Run: npx tsx scripts/build-shapes.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoPath } from 'd3-geo'

const BOX = 300, PAD = 6, BEND = 1.4 // drop bends smaller than this many square units
const w = JSON.parse(readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8'))
const countries = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const byNum = new Map(countries.filter((c: any) => c.numeric).map((c: any) => [c.numeric, c.id]))
/** Specks and scattered islands: nothing to recognise. */
const NOTHING = 'va mc nr tv mh fm ki mv sc pw to km ag kn vc gd mu st cv bh sg sm lc dm ad li bb mt ws'.split(' ')

/** Spread out by nature, so every piece counts. */
const WHOLE = ['id', 'ph', 'ps', 'sb', 'vu', 'fj', 'pg', 'bs']

type P = [number, number]
const tri = (a: P, b: P, c: P) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2
const size = (r: P[]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2)
/** Remove the least noticeable corner until every one left matters. */
function thin(r: P[]): P[] {
  const a = r.slice()
  while (a.length > 4) {
    let k = -1, low = BEND
    for (let i = 0; i < a.length; i++) { const t = tri(a[(i + a.length - 1) % a.length], a[i], a[(i + 1) % a.length]); if (t < low) { low = t; k = i } }
    if (k < 0) break
    a.splice(k, 1)
  }
  return a
}

const polys = new Map<string, any[]>()
for (const g of w.objects.countries.geometries) {
  const id: any = g.id ? byNum.get(String(g.id)) : g.properties.name === 'Kosovo' ? 'xk' : undefined
  if (!id || (g.id && g.properties.name === 'Kosovo')) continue
  const f: any = feature(w, g), ps = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  polys.set(id, [...(polys.get(id) ?? []), ...ps.map((coordinates: any) => ({ type: 'Polygon', coordinates }))])
}

const out: Record<string, string> = {}
for (const c of countries) {
  if (NOTHING.includes(c.id)) continue
  const all = (polys.get(c.id) ?? []).map((p) => ({ p, a: geoArea(p), at: geoCentroid(p) })).sort((a, b) => b.a - a.a)
  if (!all.length) { console.log('no outline', c.id); NOTHING.push(c.id); continue }
  // Keep the homeland: far-off islands and overseas regions would shrink it to a dot.
  const main = all[0], wide = Math.sqrt(main.a)
  const near = (q: (typeof all)[0]) => Math.min(...main.p.coordinates[0].filter((_: any, i: number) => i % 5 === 0).map((m: any) => geoDistance(m, q.at))) - Math.sqrt(q.a) / 2
  const keep = all.filter((q) => q === main || WHOLE.includes(c.id) || near(q) < wide * (q.a > main.a * 0.1 ? 1 : 0.45))
  const geo = { type: 'MultiPolygon', coordinates: keep.map((q) => q.p.coordinates) } as any, at = geoCentroid(geo)
  const proj = geoAzimuthalEqualArea().rotate([-at[0], -at[1]]).fitExtent([[PAD, PAD], [BOX - PAD, BOX - PAD]], geo).precision(0.1)
  const rings: P[][] = []; let cur: P[] = []
  geoPath(proj, { beginPath() {}, moveTo: (x: number, y: number) => { cur = [[x, y]]; rings.push(cur) }, lineTo: (x: number, y: number) => { cur.push([x, y]) }, closePath() {}, arc() {} } as any)(geo)
  const biggest = Math.max(...rings.map(size))
  out[c.id] = rings.filter((r) => size(r) > (size(r) === biggest ? 0 : 5)).map(thin).map((r) => {
    let d = '', x = 0, y = 0
    r.forEach((p, i) => { const nx = Math.round(p[0] * 10), ny = Math.round(p[1] * 10); d += (i ? 'l' : 'M') + (i ? `${(nx - x) / 10} ${(ny - y) / 10}` : `${nx / 10} ${ny / 10}`); x = nx; y = ny })
    return d.replace(/l(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `l${a}${b.startsWith('-') ? '' : ' '}${b}`) + 'z'
  }).join('')
}
writeFileSync('src/globe/shapes.json', JSON.stringify(out))
writeFileSync('src/core/shapeless.json', JSON.stringify(NOTHING.sort()))
console.log({ shapes: Object.keys(out).length, without: NOTHING.length, kb: JSON.stringify(out).length >> 10 })
