// Facts for the country and state pages: src/globe/facts.json
// Countries: World Bank population, total (CC BY 4.0) via datasets/population; Natural Earth (public domain) fills gaps.
// States: US Census Bureau estimates for 1 July 2025 (public domain), in us-facts.txt.
// Neighbours are worked out from the map outlines, then corrected below where the outlines are too coarse.
// Run: npx tsx scripts/build-facts.ts population.csv ne_50m_admin_0_countries.geojson
import { readFileSync, writeFileSync } from 'node:fs'
import { neighbors } from 'topojson-client'
import lib from 'i18n-iso-countries'

const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'))
const countries = json('src/globe/places.json').filter((p: any) => p.id), states = json('src/globe/us.json').filter((p: any) => p.id)
type Fact = { pop: number; near: string[]; capital?: string }
const out: Record<string, Fact> = {}

/** Borders the outlines miss: the Zambezi crossing, Somaliland drawn apart from Somalia, and Ceuta and Melilla. */
const ADD: [string, string][] = [['bw', 'zm'], ['dj', 'so'], ['es', 'ma']]

const latest = new Map<string, { y: number; n: number }>()
for (const l of readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1)) {
  const m = l.match(/,([A-Z]{3}),(\d{4}),([\d.]+)\s*$/)
  if (m && +m[2] > (latest.get(m[1])?.y ?? 0)) latest.set(m[1], { y: +m[2], n: Math.round(+m[3]) })
}
const ne = new Map<string, number>(json(process.argv[3]).features.map((f: any) => [f.properties.ISO_A2_EH.toLowerCase(), f.properties.POP_EST]))
const world = json('node_modules/world-atlas/countries-50m.json').objects.countries.geometries
const touch = neighbors(world), at = new Map<string, number>(world.map((g: any, i: number) => [lib.numericToAlpha2(String(g.id).padStart(3, '0'))?.toLowerCase() ?? (g.properties.name === 'Kosovo' ? 'xk' : `?${i}`), i]))
const idAt = new Map([...at].map(([id, i]) => [i, id]))
const old: string[] = [], filled: string[] = []
for (const c of countries) {
  const a3 = c.id === 'xk' ? 'XKX' : lib.alpha2ToAlpha3(c.id.toUpperCase())!, wb = latest.get(a3)
  if (wb && wb.y < 2024) old.push(`${c.name} ${wb.y}`)
  if (!wb) filled.push(c.name)
  const pop = wb?.n ?? ne.get(c.id)
  if (!pop) throw new Error(`no population: ${c.name}`)
  out[c.id] = { pop, near: (at.has(c.id) ? touch[at.get(c.id)!] : []).map((i: number) => idAt.get(i)!).filter((id: string) => countries.some((x: any) => x.id === id)) }
}
const link = (a: string, b: string) => { for (const [x, y] of [[a, b], [b, a]]) if (!out[x].near.includes(y)) out[x].near.push(y) }
ADD.forEach(([a, b]) => link(a, b))

const us = json('node_modules/us-atlas/states-10m.json').objects.states.geometries, ut = neighbors(us), sid = (n: string) => states.find((s: any) => s.name === n)?.id
const rows = readFileSync('scripts/us-facts.txt', 'utf8').trim().split('\n').map((l) => l.split('|'))
for (const [name, capital, pop] of rows) {
  const i = us.findIndex((g: any) => g.properties.name === name)
  if (!sid(name) || i < 0) throw new Error(name)
  out[sid(name)] = { pop: +pop, capital, near: ut[i].map((j: number) => sid(us[j].properties.name)).filter(Boolean) }
}
const name = new Map([...countries, ...states].map((p: any) => [p.id, p.name]))
for (const f of Object.values(out)) f.near.sort((a, b) => name.get(a)!.localeCompare(name.get(b)!))
writeFileSync('src/globe/facts.json', JSON.stringify(out))

const sum = rows.reduce((n, r) => n + +r[2], 0)
console.log({ places: Object.keys(out).length, states: rows.length, stateTotal: sum, old, filled })
if (rows.length !== 50) throw new Error('states missing')
