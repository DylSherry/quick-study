// Finds which flags look alike by comparing small pictures of them. Writes src/core/lookalikes.json.
// Run: npx tsx scripts/build-lookalikes.ts
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const W = 12, H = 9, KEEP = 5
const countries: any[] = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))

const lab = (r: number, g: number, b: number) => {
  const [x, y, z] = [r, g, b].map((v) => (v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92).reduce((o, v, i) => {
    const m = [[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]][i]
    return o.map((q, k) => q + v * m[k])
  }, [0, 0, 0]).map((v, i) => { v /= [0.9505, 1, 1.089][i]; return v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116 })
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}
const pics = new Map<string, number[][]>()
for (const c of countries) {
  const d = await sharp(`public${c.flag}`).resize(W, H, { fit: 'fill' }).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer()
  pics.set(c.id, Array.from({ length: W * H }, (_, i) => lab(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])))
}
const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** Same place, same colour; plus same colours anywhere, so a rearranged tricolour still counts. */
const diff = (a: number[][], b: number[][]) => {
  const place = a.reduce((s, p, i) => s + Math.min(60, dist(p, b[i])), 0) / a.length
  const near = (x: number[][], y: number[][]) => x.reduce((s, p) => s + Math.min(60, ...y.map((q) => dist(p, q))), 0) / x.length
  return place * 0.65 + ((near(a, b) + near(b, a)) / 2) * 1.2
}
// Pairs people famously mix up that a picture comparison can underrate.
const FAMOUS = 'td-ro ie-ci nl-lu au-nz sn-ml ml-gn gn-cm si-sk si-ru sk-rs no-is ve-co co-ec id-pl mc-pl sv-ni ni-hn hn-gt us-lr us-my jo-ps sd-ps ae-kw iq-sy sy-eg eg-ye at-lv pe-ca it-mx it-ie in-ne hu-bg hu-ir tj-ir ar-uy gr-uy fi-se dk-ch ch-to qa-bh tn-tr cu-pr za-vu gw-gh bf-gh st-gh kn-tz ag-kn ba-xk ki-ag fj-tv au-tv tv-nz mh-nr pw-bd bd-jp jp-pw kg-mk kr-jp la-th th-cr cr-kp ee-bw lt-et et-bo bo-gh be-de tw-ws so-vn cn-vn ma-vn mr-pk pk-tm dz-pk az-uz'
  .split(' ').map((p) => p.split('-'))
const out: Record<string, string[]> = {}
for (const a of countries) {
  const near = countries.filter((b) => b.id !== a.id).map((b) => [diff(pics.get(a.id)!, pics.get(b.id)!), b.id] as const).sort((x, y) => x[0] - y[0])
  const famous = FAMOUS.flatMap(([x, y]) => (x === a.id ? [y] : y === a.id ? [x] : [])).filter((id) => pics.has(id))
  out[a.id] = [...new Set([...famous, ...near.slice(0, KEEP).map((n) => n[1])])].slice(0, 7)
}
writeFileSync('src/core/lookalikes.json', JSON.stringify(out))
const name = (id: string) => countries.find((c) => c.id === id).name
for (const id of ['td', 'nl', 'au', 'sn', 'pl', 'us', 'ke', 'br', 'jp', 'cy', 'za', 'np', 'pg', 'qa']) console.log(name(id).padEnd(18), out[id].map(name).join(', '))
