// Shared by the world and US map builders: outlines in, compact file out.
import { gzipSync } from 'node:zlib'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { Q } from '../src/globe/mesh'

export type P = [number, number]
export type Shape = { place: number; rings: P[][] }
// Flat lon/lat projection. d3 cuts shapes cleanly at the date line and poles for us.
const proj = geoEquirectangular().scale(180 / Math.PI).translate([0, 0]).precision(0)
export function trace(geo: any): P[][] {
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
export const area = (r: P[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0) / 2
export const inside = (p: P, r: P[]) => {
  let c = false
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c
  return c
}

export function addShape(shapes: Shape[], rings: P[][], place: number) {
  const outer = rings.filter((r) => Math.abs(area(r)) > 1e-7).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))
  const groups: P[][][] = []
  for (const r of outer) {
    const host = groups.find((g) => inside(r[0], g[0]) && inside(r[r.length >> 1], g[0]))
    if (host) host.push(r); else groups.push([r])
  }
  for (const g of groups) shapes.push({ place, rings: g })
}

export function centre(places: any[], shapes: Shape[]) {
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
}

/** Int16 stream described in src/globe/mesh.ts. */
export function encode(shapes: Shape[], borders: P[][]) {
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
return { data, gz }
}
