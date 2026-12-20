// Builds the Birds topic from iNaturalist (CC0 / CC-BY photos only).
// Run on a machine with internet:  npx tsx scripts/build-birds.ts
// Writes public/topics/birds/{manifest.json,birds.json,photos/*.webp} and adds "birds" to public/topics/index.json.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

// name|scientific name|group
const SPECIES = `
Cape Sparrow|Passer melanurus|Garden
House Sparrow|Passer domesticus|Garden
Cape Weaver|Ploceus capensis|Garden
Southern Masked Weaver|Ploceus velatus|Garden
Southern Red Bishop|Euplectes orix|Garden
Cape White-eye|Zosterops virens|Garden
Cape Robin-Chat|Dessonornis caffer|Garden
Cape Wagtail|Motacilla capensis|Garden
Southern Fiscal|Lanius collaris|Garden
Cape Bulbul|Pycnonotus capensis|Garden
Dark-capped Bulbul|Pycnonotus tricolor|Garden
Speckled Mousebird|Colius striatus|Garden
Red-faced Mousebird|Urocolius indicus|Garden
Laughing Dove|Spilopelia senegalensis|Garden
Cape Turtle Dove|Streptopelia capicola|Garden
Speckled Pigeon|Columba guinea|Garden
Hadeda Ibis|Bostrychia hagedash|Garden
Common Myna|Acridotheres tristis|Garden
Pied Crow|Corvus albus|Garden
Cape Glossy Starling|Lamprotornis nitens|Garden
Red-winged Starling|Onychognathus morio|Garden
Crested Barbet|Trachyphonus vaillantii|Garden
Black-collared Barbet|Lybius torquatus|Garden
Cape Sugarbird|Promerops cafer|Fynbos
Malachite Sunbird|Nectarinia famosa|Fynbos
Southern Double-collared Sunbird|Cinnyris chalybeus|Fynbos
Amethyst Sunbird|Chalcomitra amethystina|Fynbos
Cape Spurfowl|Pternistis capensis|Fynbos
African Hoopoe|Upupa africana|Bushveld
Lilac-breasted Roller|Coracias caudatus|Bushveld
Southern Yellow-billed Hornbill|Tockus leucomelas|Bushveld
African Grey Hornbill|Lophoceros nasutus|Bushveld
Fork-tailed Drongo|Dicrurus adsimilis|Bushveld
Grey Go-away-bird|Crinifer concolor|Bushveld
Purple-crested Turaco|Gallirex porphyreolophus|Bushveld
Helmeted Guineafowl|Numida meleagris|Bushveld
Ostrich|Struthio camelus|Bushveld
Secretarybird|Sagittarius serpentarius|Bushveld
Blue Crane|Grus paradisea|Bushveld
Blacksmith Lapwing|Vanellus armatus|Water
Crowned Lapwing|Vanellus coronatus|Bushveld
Egyptian Goose|Alopochen aegyptiaca|Water
African Sacred Ibis|Threskiornis aethiopicus|Water
Cattle Egret|Bubulcus ibis|Water
Grey Heron|Ardea cinerea|Water
Malachite Kingfisher|Corythornis cristatus|Water
Pied Kingfisher|Ceryle rudis|Water
Greater Flamingo|Phoenicopterus roseus|Water
African Penguin|Spheniscus demersus|Coast
Kelp Gull|Larus dominicanus|Coast
African Fish Eagle|Haliaeetus vocifer|Raptors
Black-winged Kite|Elanus caeruleus|Raptors
Jackal Buzzard|Buteo rufofuscus|Raptors
Rock Kestrel|Falco rupicolus|Raptors
Spotted Eagle-Owl|Bubo africanus|Raptors
Western Barn Owl|Tyto alba|Raptors
`.trim().split('\n').map((l) => { const [name, scientific, group] = l.split('|'); return { name, scientific, group } })

const API = 'https://api.inaturalist.org/v1'
const PLACE_SOUTH_AFRICA = 6986
const PHOTOS_PER_SPECIES = 2
const OK = new Set(['cc0', 'cc-by'])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)) // be polite: ~1 req/s
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

async function getJson(url: string) {
  const res = await fetch(url, { headers: { 'User-Agent': 'study-app-builder (personal project)' } })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  await sleep(1000)
  return res.json()
}

mkdirSync('public/topics/birds/photos', { recursive: true })
const out: unknown[] = []
for (const sp of SPECIES) {
  const id = slug(sp.name)
  const obs = await getJson(`${API}/observations?taxon_name=${encodeURIComponent(sp.scientific)}&quality_grade=research&photo_license=cc0,cc-by&place_id=${PLACE_SOUTH_AFRICA}&order_by=votes&per_page=20`)
  const photos: { file: string; credit: string; licence: string; url: string }[] = []
  for (const o of obs.results) {
    for (const p of o.photos ?? []) {
      if (photos.length >= PHOTOS_PER_SPECIES) break
      if (!OK.has(String(p.license_code).toLowerCase())) continue
      const img = await fetch(String(p.url).replace('/square.', '/medium.'))
      if (!img.ok) continue
      const file = `photos/${id}-${photos.length + 1}.webp`
      await sharp(Buffer.from(await img.arrayBuffer())).resize(800, 800, { fit: 'inside' }).webp({ quality: 78 }).toFile(`public/topics/birds/${file}`)
      photos.push({
        file: `/topics/birds/${file}`,
        credit: String(p.attribution),
        licence: p.license_code.toLowerCase() === 'cc0' ? 'CC0' : 'CC-BY',
        url: `https://www.inaturalist.org/photos/${p.id}`,
      })
    }
    if (photos.length >= PHOTOS_PER_SPECIES) break
  }
  if (photos.length === 0) { console.warn(`No usable photos for ${sp.name}, skipped`); continue }
  out.push({ id, name: sp.name, scientific: sp.scientific, group: sp.group, photo: photos[0].file, photos })
  console.log(`${sp.name}: ${photos.length} photo(s)`)
}

writeFileSync('public/topics/birds/birds.json', JSON.stringify(out, null, 1))
writeFileSync('public/topics/birds/manifest.json', JSON.stringify({
  id: 'birds', name: 'Birds', itemsFile: 'birds.json',
  groups: ['Garden', 'Fynbos', 'Bushveld', 'Water', 'Coast', 'Raptors'],
  modes: [
    { id: 'learn', mode: 'photo-learn', label: 'Learn' },
    { id: 'id', mode: 'choice-quiz', label: 'Photo ID', prompt: 'photo', answer: 'name' },
  ],
}, null, 1))
const index = JSON.parse(readFileSync('public/topics/index.json', 'utf8'))
if (!index.includes('birds')) writeFileSync('public/topics/index.json', JSON.stringify([...index, 'birds']))
console.log(`Done: ${out.length} species`)
