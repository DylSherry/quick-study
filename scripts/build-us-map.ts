// The US states map: public/topics/us/globe.bin (gzipped), src/globe/us.json and the quiz list.
// Sources: US Census Bureau state outlines via us-atlas, Natural Earth land via world-atlas and Natural Earth
// lakes (all public domain). Lakes file: ne_50m_lakes.geojson from nvkelso/natural-earth-vector.
// Run: npx tsx scripts/build-us-map.ts path/to/ne_50m_lakes.geojson
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { feature, mesh } from 'topojson-client'
import { geoArea } from 'd3-geo'
import { presimplify, simplify } from 'topojson-simplify'
import { decode, buildMesh, placeAt } from '../src/globe/mesh'
import { addShape, centre, encode, inside, trace, type P, type Shape } from './outline'

const REGIONS: Record<string, string> = {
  Northeast: 'Connecticut,Maine,Massachusetts,New Hampshire,New Jersey,New York,Pennsylvania,Rhode Island,Vermont',
  Midwest: 'Illinois,Indiana,Iowa,Kansas,Michigan,Minnesota,Missouri,Nebraska,North Dakota,Ohio,South Dakota,Wisconsin',
  South: 'Alabama,Arkansas,Delaware,Florida,Georgia,Kentucky,Louisiana,Maryland,Mississippi,North Carolina,Oklahoma,South Carolina,Tennessee,Texas,Virginia,West Virginia',
  West: 'Alaska,Arizona,California,Colorado,Hawaii,Idaho,Montana,Nevada,New Mexico,Oregon,Utah,Washington,Wyoming',
}
const TINY = ['Rhode Island', 'Delaware']
const load = (f: string) => simplify(presimplify(JSON.parse(readFileSync(f, 'utf8'))), 0.002) as any
const us = load('node_modules/us-atlas/states-10m.json'), world = load('node_modules/world-atlas/countries-50m.json')
const byName = new Map<string, any>(us.objects.states.geometries.map((g: any) => [g.properties.name, g]))
const shapes: Shape[] = []
const add = (geo: any, place: number) => {
  for (const c of geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates) addShape(shapes, trace({ type: 'Polygon', coordinates: c }), place)
}

const slug = (n: string) => `us-${n.toLowerCase().replace(/ /g, '-')}`
const places: any[] = Object.entries(REGIONS).flatMap(([group, names]) => names.split(',').map((name) => ({ id: slug(name), name, group, ...(TINY.includes(name) && { dot: true }) }))).sort((a, b) => a.name.localeCompare(b.name))
if (places.length !== 50) throw new Error(`${places.length} states`)
const DC = places.push({ id: null, name: 'Washington, D.C.' }) - 1, LAND = places.push({ id: null, name: 'Outside the US' }) - 1, WATER = places.push({ id: null, name: 'Great Lakes', water: true }) - 1

// Later shapes draw on top: other countries, then the lakes, then the states.
const isUS = (g: any) => String(g.id) === '840'
for (const g of world.objects.countries.geometries) if (!isUS(g)) add((feature(world, g) as any).geometry, LAND)
const lakes = JSON.parse(readFileSync(process.argv[2], 'utf8')).features.filter((f: any) => /^Lake (Superior|Huron|Michigan|Erie|Ontario|Saint Clair)$/.test(f.properties.name))
if (lakes.length !== 6) throw new Error('lakes missing')
for (const f of lakes) add(f.geometry, WATER)
add((feature(us, byName.get('District of Columbia')) as any).geometry, DC)
places.forEach((p, i) => {
  if (!p.id) return
  const f: any = feature(us, byName.get(p.name))
  p.wide = +((Math.sqrt(geoArea(f)) * 180) / Math.PI).toFixed(1)
  add(f.geometry, i)
})
centre(places, shapes)

// State lines, other countries' borders, and the US border wherever it runs over land.
const quiz = new Set(places.filter((p) => p.id).map((p) => p.name).concat('District of Columbia'))
const wet = shapes.filter((s) => s.place === WATER).map((s) => s.rings[0])
const dry = (l: P[]) => {
  const out: P[][] = [[]]
  for (const p of l) if (wet.some((r) => inside(p, r))) out.push([]); else out.at(-1)!.push(p)
  return out
}
const borders = [
  ...trace(mesh(us, us.objects.states, (a: any, b: any) => a !== b && quiz.has(a.properties.name) && quiz.has(b.properties.name))),
  ...trace(mesh(world, world.objects.countries, (a: any, b: any) => a !== b && !isUS(a) && !isUS(b))),
  ...trace(mesh(world, world.objects.countries, (a: any, b: any) => a !== b && (isUS(a) || isUS(b)))).flatMap(dry),
].filter((l) => l.length > 1)

const { data, gz } = encode(shapes, borders)
mkdirSync('public/topics/us', { recursive: true })
writeFileSync('public/topics/us/globe.bin', gz)
writeFileSync('src/globe/us.json', JSON.stringify(places))
writeFileSync('public/topics/us/states.json', JSON.stringify(places.filter((p) => p.id).map(({ id, name, group }) => ({ id, name, group }))))
writeFileSync('public/topics/us/manifest.json', JSON.stringify({ id: 'us', name: 'US states', itemsFile: 'states.json', groups: Object.keys(REGIONS), modes: [{ id: 'find', mode: 'globe-find', label: 'US states' }] }, null, 2) + '\n')

const m = buildMesh(decode(data))
console.log({ tris: m.index.length / 3, kb: gz.length >> 10 })
for (const p of places) if (p.id && places[placeAt(m, ...(p.center as P))] !== p) throw new Error(`${p.name}: its centre is not in it`)
for (const [lon, lat, want] of [[-118.24, 34.05, 'California'], [-87.65, 41.85, 'Illinois'], [-149.9, 61.2, 'Alaska'], [-155.5, 19.6, 'Hawaii'], [-71.41, 41.82, 'Rhode Island'], [-87.4, 46.5, 'Michigan'], [-84.5, 43, 'Michigan'], [-77.02, 38.9, 'Washington, D.C.'], [-79.4, 43.8, 'Outside the US'], [-99.1, 19.4, 'Outside the US']] as const) {
  const got = places[placeAt(m, lon, lat)]?.name
  if (got !== want) throw new Error(`${lon},${lat}: wanted ${want}, got ${got}`)
}
console.log('city checks ok')
