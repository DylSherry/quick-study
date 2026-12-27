// Turns compact country outlines into a GPU-ready sphere mesh. Runs once, when the globe opens.
import earcut from 'earcut'

type P = [number, number]
/** One land area: place number, then its outer ring followed by any holes. */
export type Shape = { place: number; rings: P[][] }
export type GlobeData = { shapes: Shape[]; borders: P[][] }
export type Mesh = { lonLat: Float32Array; pos: Float32Array; ids: Float32Array; index: Uint32Array; segs: Float32Array }

const MAX = 6 // degrees: longer edges are split so faces hug the sphere
const RAD = Math.PI / 180
const long = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) > MAX
const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
export const Q = 32767 / 180

export function toSphere(lon: number, lat: number): [number, number, number] {
  const l = lon * RAD, p = lat * RAD, c = Math.cos(p)
  return [c * Math.sin(l), Math.sin(p), c * Math.cos(l)]
}

/** Int16 stream: [shapes, borders], then per shape place, rings, ring lengths; then border lengths; then delta-coded points. */
export function decode(d: Int16Array): GlobeData {
  let i = 0, x = 0, y = 0
  const nShapes = d[i++], nBorders = d[i++]
  const heads: { place: number; lens: number[] }[] = []
  for (let s = 0; s < nShapes; s++) {
    const place = d[i++], n = d[i++], lens: number[] = []
    for (let r = 0; r < n; r++) lens.push(d[i++])
    heads.push({ place, lens })
  }
  const bl: number[] = []
  for (let b = 0; b < nBorders; b++) bl.push(d[i++])
  const line = (n: number): P[] => Array.from({ length: n }, () => {
    // Int16 wrap-around undoes any overflow from the delta coding.
    x = ((x + d[i++]) << 16) >> 16; y = ((y + d[i++]) << 16) >> 16
    return [x / Q, y / Q] as P
  })
  return { shapes: heads.map((h) => ({ place: h.place, rings: h.lens.map(line) })), borders: bl.map(line) }
}

export function buildMesh({ shapes, borders }: GlobeData): Mesh {
  const ll: number[] = [], ids: number[] = [], index: number[] = []
  for (const { place, rings } of shapes) {
    const seen = new Map<number, number>()
    const v = (p: P) => {
      const k = Math.round((p[0] + 180) * 500) * 200000 + Math.round((p[1] + 90) * 500)
      let i = seen.get(k)
      if (i === undefined) { i = ids.length; seen.set(k, i); ll.push(p[0], p[1]); ids.push(place) }
      return i
    }
    const tri = (a: P, b: P, c: P): void => {
      // Each edge decides alone whether to split, so neighbouring faces always agree.
      const ab = long(a, b), bc = long(b, c), ca = long(c, a), n = +ab + +bc + +ca
      if (n === 0) {
        const i = v(a), j = v(b), k = v(c)
        // Always anticlockwise seen from outside, so the graphics chip can tell the near side from the far side.
        if (i !== j && j !== k && i !== k) { if ((b[0] - a[0]) * (c[1] - a[1]) < (b[1] - a[1]) * (c[0] - a[0])) index.push(i, k, j); else index.push(i, j, k) }
      } else if (n === 3) {
        const x = mid(a, b), y = mid(b, c), z = mid(c, a)
        tri(a, x, z); tri(x, b, y); tri(z, y, c); tri(x, y, z)
      } else if (n === 1) {
        if (ab) { const x = mid(a, b); tri(a, x, c); tri(x, b, c) } else if (bc) tri(b, c, a); else tri(c, a, b)
      } else if (!ab) { const y = mid(b, c), z = mid(c, a); tri(z, y, c); tri(a, b, y); tri(a, y, z) }
      else if (!bc) tri(b, c, a)
      else tri(c, a, b)
    }
    const flat: number[] = [], holes: number[] = []
    rings.forEach((r, i) => { if (i) holes.push(flat.length / 2); for (const p of r) flat.push(p[0], p[1]) })
    const at = (i: number): P => [flat[i * 2], flat[i * 2 + 1]]
    const t = earcut(flat, holes)
    for (let i = 0; i < t.length; i += 3) tri(at(t[i]), at(t[i + 1]), at(t[i + 2]))
  }
  const segs: number[] = []
  const seg = (a: P, b: P): void => {
    if (long(a, b)) { const m = mid(a, b); seg(a, m); seg(m, b) } else segs.push(...toSphere(...a), ...toSphere(...b))
  }
  for (const l of borders) for (let i = 1; i < l.length; i++) seg(l[i - 1], l[i])
  const pos = new Float32Array(ids.length * 3)
  for (let i = 0; i < ids.length; i++) pos.set(toSphere(ll[i * 2], ll[i * 2 + 1]), i * 3)
  return { lonLat: Float32Array.from(ll), pos, ids: Float32Array.from(ids), index: Uint32Array.from(index), segs: Float32Array.from(segs) }
}

/** Which place contains lon/lat? -1 for sea. */
export function placeAt(m: Mesh, lon: number, lat: number): number {
  const { index: ix, lonLat: p } = m
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 2, b = ix[i + 1] * 2, c = ix[i + 2] * 2
    const d1 = (lon - p[b]) * (p[a + 1] - p[b + 1]) - (p[a] - p[b]) * (lat - p[b + 1])
    const d2 = (lon - p[c]) * (p[b + 1] - p[c + 1]) - (p[b] - p[c]) * (lat - p[c + 1])
    const d3 = (lon - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (lat - p[a + 1])
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return m.ids[ix[i]]
  }
  return -1
}
