// Draws the app icon and the picture shown when the link is shared. Run: npx tsx scripts/build-icon.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { presimplify, simplify } from 'topojson-simplify'
import { geoOrthographic, geoPath } from 'd3-geo'
import sharp from 'sharp'
const w: any = simplify(presimplify(JSON.parse(readFileSync('node_modules/world-atlas/countries-110m.json', 'utf8'))), 1.2)
const cs: any[] = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const group = new Map(cs.map((c) => [c.numeric, c.group]))
const HUE: any = { Africa: '#f59e0b', Europe: '#3b82f6', Asia: '#f05276', Americas: '#10b981', Oceania: '#8b5cf6' }
function globe(cx: number, cy: number, R: number) {
  const p = geoPath(geoOrthographic().rotate([-22, -16]).scale(R).translate([cx, cy]).clipAngle(90)).digits(1), by: any = {}
  for (const f of (feature(w, w.objects.countries) as any).features) { const d = p(f), c = HUE[group.get(String(f.id))!] ?? '#5c6b7e'; if (d) (by[c] ??= []).push(d) }
  return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#1a3350"/>` + Object.entries(by).map(([c, d]) => `<path fill="${c}" stroke="${c}" stroke-width="${R / 150}" stroke-linejoin="round" d="${(d as string[]).join('')}"/>`).join('')
}
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0d1117"/>${globe(256, 256, 196)}</svg>`
writeFileSync('public/icon.svg', icon)
for (const [n, f] of [[192, 'icon-192'], [512, 'icon-512'], [180, 'apple-180']] as const) await sharp(Buffer.from(icon)).resize(n, n).png().toFile(`public/icons/${f}.png`)
const share = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#0d1117"/>${globe(890, 315, 250)}
<text x="80" y="300" font-family="Inter, DejaVu Sans, sans-serif" font-weight="700" font-size="86" fill="#eef2f7" letter-spacing="-3">Quick Study</text>
<text x="82" y="366" font-family="Inter, DejaVu Sans, sans-serif" font-size="34" fill="#a0abb9">Learn every country,</text><text x="82" y="412" font-family="Inter, DejaVu Sans, sans-serif" font-size="34" fill="#a0abb9">flag and capital.</text></svg>`
await sharp(Buffer.from(share)).jpeg({ quality: 86 }).toFile('public/share.jpg')
console.log('icon', icon.length >> 10, 'KB svg')
