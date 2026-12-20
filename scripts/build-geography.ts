// Builds public/topics/geography/{countries.json,world.json} and copies flags.
// Sources: world-atlas (Natural Earth, public domain), flag-icons (MIT),
// i18n-iso-countries (MIT, numeric codes). Capitals/names below are facts, hand-curated.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs'
import { feature } from 'topojson-client'
import { geoCentroid } from 'd3-geo'
import countriesLib from 'i18n-iso-countries'

// id|name|capital|group|altNames (; separated)
const TABLE = `
dz|Algeria|Algiers|Africa|
ao|Angola|Luanda|Africa|
bj|Benin|Porto-Novo|Africa|
bw|Botswana|Gaborone|Africa|
bf|Burkina Faso|Ouagadougou|Africa|
bi|Burundi|Gitega|Africa|
cv|Cape Verde|Praia|Africa|Cabo Verde
cm|Cameroon|Yaoundé|Africa|
cf|Central African Republic|Bangui|Africa|CAR
td|Chad|N'Djamena|Africa|
km|Comoros|Moroni|Africa|
cg|Republic of the Congo|Brazzaville|Africa|Congo;Congo-Brazzaville
cd|DR Congo|Kinshasa|Africa|Democratic Republic of the Congo;DRC;Congo-Kinshasa
ci|Côte d'Ivoire|Yamoussoukro|Africa|Ivory Coast;Cote d'Ivoire
dj|Djibouti|Djibouti|Africa|
eg|Egypt|Cairo|Africa|
gq|Equatorial Guinea|Malabo|Africa|
er|Eritrea|Asmara|Africa|
sz|Eswatini|Mbabane|Africa|Swaziland
et|Ethiopia|Addis Ababa|Africa|
ga|Gabon|Libreville|Africa|
gm|Gambia|Banjul|Africa|The Gambia
gh|Ghana|Accra|Africa|
gn|Guinea|Conakry|Africa|
gw|Guinea-Bissau|Bissau|Africa|
ke|Kenya|Nairobi|Africa|
ls|Lesotho|Maseru|Africa|
lr|Liberia|Monrovia|Africa|
ly|Libya|Tripoli|Africa|
mg|Madagascar|Antananarivo|Africa|
mw|Malawi|Lilongwe|Africa|
ml|Mali|Bamako|Africa|
mr|Mauritania|Nouakchott|Africa|
mu|Mauritius|Port Louis|Africa|
ma|Morocco|Rabat|Africa|
mz|Mozambique|Maputo|Africa|
na|Namibia|Windhoek|Africa|
ne|Niger|Niamey|Africa|
ng|Nigeria|Abuja|Africa|
rw|Rwanda|Kigali|Africa|
st|São Tomé and Príncipe|São Tomé|Africa|Sao Tome and Principe
sn|Senegal|Dakar|Africa|
sc|Seychelles|Victoria|Africa|
sl|Sierra Leone|Freetown|Africa|
so|Somalia|Mogadishu|Africa|
za|South Africa|Pretoria|Africa|
ss|South Sudan|Juba|Africa|
sd|Sudan|Khartoum|Africa|
tz|Tanzania|Dodoma|Africa|
tg|Togo|Lomé|Africa|
tn|Tunisia|Tunis|Africa|
ug|Uganda|Kampala|Africa|
zm|Zambia|Lusaka|Africa|
zw|Zimbabwe|Harare|Africa|
al|Albania|Tirana|Europe|
ad|Andorra|Andorra la Vella|Europe|
at|Austria|Vienna|Europe|
by|Belarus|Minsk|Europe|
be|Belgium|Brussels|Europe|
ba|Bosnia and Herzegovina|Sarajevo|Europe|Bosnia
bg|Bulgaria|Sofia|Europe|
hr|Croatia|Zagreb|Europe|
cz|Czechia|Prague|Europe|Czech Republic
dk|Denmark|Copenhagen|Europe|
ee|Estonia|Tallinn|Europe|
fi|Finland|Helsinki|Europe|
fr|France|Paris|Europe|
de|Germany|Berlin|Europe|
gr|Greece|Athens|Europe|
hu|Hungary|Budapest|Europe|
is|Iceland|Reykjavík|Europe|
ie|Ireland|Dublin|Europe|
it|Italy|Rome|Europe|
lv|Latvia|Riga|Europe|
li|Liechtenstein|Vaduz|Europe|
lt|Lithuania|Vilnius|Europe|
lu|Luxembourg|Luxembourg|Europe|
mt|Malta|Valletta|Europe|
md|Moldova|Chișinău|Europe|
mc|Monaco|Monaco|Europe|
me|Montenegro|Podgorica|Europe|
nl|Netherlands|Amsterdam|Europe|Holland
mk|North Macedonia|Skopje|Europe|Macedonia
no|Norway|Oslo|Europe|
pl|Poland|Warsaw|Europe|
pt|Portugal|Lisbon|Europe|
ro|Romania|Bucharest|Europe|
ru|Russia|Moscow|Europe|
sm|San Marino|San Marino|Europe|
rs|Serbia|Belgrade|Europe|
sk|Slovakia|Bratislava|Europe|
si|Slovenia|Ljubljana|Europe|
es|Spain|Madrid|Europe|
se|Sweden|Stockholm|Europe|
ch|Switzerland|Bern|Europe|
ua|Ukraine|Kyiv|Europe|
gb|United Kingdom|London|Europe|UK;Great Britain;Britain
va|Vatican City|Vatican City|Europe|Holy See;Vatican
xk|Kosovo|Pristina|Europe|
af|Afghanistan|Kabul|Asia|
am|Armenia|Yerevan|Asia|
az|Azerbaijan|Baku|Asia|
bh|Bahrain|Manama|Asia|
bd|Bangladesh|Dhaka|Asia|
bt|Bhutan|Thimphu|Asia|
bn|Brunei|Bandar Seri Begawan|Asia|
kh|Cambodia|Phnom Penh|Asia|
cn|China|Beijing|Asia|
cy|Cyprus|Nicosia|Asia|
ge|Georgia|Tbilisi|Asia|
in|India|New Delhi|Asia|
id|Indonesia|Jakarta|Asia|
ir|Iran|Tehran|Asia|
iq|Iraq|Baghdad|Asia|
il|Israel|Jerusalem|Asia|
jp|Japan|Tokyo|Asia|
jo|Jordan|Amman|Asia|
kz|Kazakhstan|Astana|Asia|
kw|Kuwait|Kuwait City|Asia|
kg|Kyrgyzstan|Bishkek|Asia|
la|Laos|Vientiane|Asia|
lb|Lebanon|Beirut|Asia|
my|Malaysia|Kuala Lumpur|Asia|
mv|Maldives|Malé|Asia|
mn|Mongolia|Ulaanbaatar|Asia|
mm|Myanmar|Naypyidaw|Asia|Burma
np|Nepal|Kathmandu|Asia|
kp|North Korea|Pyongyang|Asia|
om|Oman|Muscat|Asia|
pk|Pakistan|Islamabad|Asia|
ps|Palestine|East Jerusalem|Asia|
ph|Philippines|Manila|Asia|
qa|Qatar|Doha|Asia|
sa|Saudi Arabia|Riyadh|Asia|
sg|Singapore|Singapore|Asia|
kr|South Korea|Seoul|Asia|
lk|Sri Lanka|Sri Jayawardenepura Kotte|Asia|
sy|Syria|Damascus|Asia|
tw|Taiwan|Taipei|Asia|
tj|Tajikistan|Dushanbe|Asia|
th|Thailand|Bangkok|Asia|
tl|Timor-Leste|Dili|Asia|East Timor
tr|Turkey|Ankara|Asia|Türkiye;Turkiye
tm|Turkmenistan|Ashgabat|Asia|
ae|United Arab Emirates|Abu Dhabi|Asia|UAE
uz|Uzbekistan|Tashkent|Asia|
vn|Vietnam|Hanoi|Asia|Viet Nam
ye|Yemen|Sanaa|Asia|
ag|Antigua and Barbuda|Saint John's|Americas|
ar|Argentina|Buenos Aires|Americas|
bs|Bahamas|Nassau|Americas|The Bahamas
bb|Barbados|Bridgetown|Americas|
bz|Belize|Belmopan|Americas|
bo|Bolivia|Sucre|Americas|
br|Brazil|Brasília|Americas|
ca|Canada|Ottawa|Americas|
cl|Chile|Santiago|Americas|
co|Colombia|Bogotá|Americas|
cr|Costa Rica|San José|Americas|
cu|Cuba|Havana|Americas|
dm|Dominica|Roseau|Americas|
do|Dominican Republic|Santo Domingo|Americas|
ec|Ecuador|Quito|Americas|
sv|El Salvador|San Salvador|Americas|
gd|Grenada|St. George's|Americas|
gt|Guatemala|Guatemala City|Americas|
gy|Guyana|Georgetown|Americas|
ht|Haiti|Port-au-Prince|Americas|
hn|Honduras|Tegucigalpa|Americas|
jm|Jamaica|Kingston|Americas|
mx|Mexico|Mexico City|Americas|
ni|Nicaragua|Managua|Americas|
pa|Panama|Panama City|Americas|
py|Paraguay|Asunción|Americas|
pe|Peru|Lima|Americas|
kn|Saint Kitts and Nevis|Basseterre|Americas|St Kitts and Nevis
lc|Saint Lucia|Castries|Americas|St Lucia
vc|Saint Vincent and the Grenadines|Kingstown|Americas|St Vincent and the Grenadines
sr|Suriname|Paramaribo|Americas|
tt|Trinidad and Tobago|Port of Spain|Americas|
us|United States|Washington, D.C.|Americas|USA;United States of America;America;US
uy|Uruguay|Montevideo|Americas|
ve|Venezuela|Caracas|Americas|
au|Australia|Canberra|Oceania|
fj|Fiji|Suva|Oceania|
ki|Kiribati|South Tarawa|Oceania|
mh|Marshall Islands|Majuro|Oceania|
fm|Micronesia|Palikir|Oceania|Federated States of Micronesia
nr|Nauru|Yaren|Oceania|
nz|New Zealand|Wellington|Oceania|
pw|Palau|Ngerulmud|Oceania|
pg|Papua New Guinea|Port Moresby|Oceania|PNG
ws|Samoa|Apia|Oceania|
sb|Solomon Islands|Honiara|Oceania|
to|Tonga|Nukuʻalofa|Oceania|
tv|Tuvalu|Funafuti|Oceania|
vu|Vanuatu|Port Vila|Oceania|
`

const rows = TABLE.trim().split('\n').map((l) => {
  const [id, name, capital, group, alts] = l.split('|')
  return { id, name, capital, group, altNames: alts ? alts.split(';') : [] }
})

const numericOf = (id: string) => (id === 'xk' ? null : countriesLib.alpha2ToNumeric(id.toUpperCase()) ?? null)
const byNumeric = new Map(rows.map((r) => [numericOf(r.id), r.id]))
byNumeric.delete(null)

const load = (f: string) => JSON.parse(readFileSync(`node_modules/world-atlas/${f}`, 'utf8'))
const w110 = load('countries-110m.json')
const w50 = load('countries-50m.json')

// Tag 110m geometries with our country id (cid). Unmatched shapes (e.g. Somaliland) stay as plain land.
const cidFor = (g: any) => (g.id ? byNumeric.get(String(g.id)) : g.properties?.name === 'Kosovo' ? 'xk' : undefined) ?? null
for (const g of w110.objects.countries.geometries) g.properties = { cid: cidFor(g) }
for (const g of w50.objects.countries.geometries) g.properties = { ...g.properties, cid: cidFor(g) }

const f110 = new Map((feature(w110, w110.objects.countries) as any).features.filter((f: any) => f.properties.cid).map((f: any) => [f.properties.cid, f]))
const f50 = new Map((feature(w50, w50.objects.countries) as any).features.filter((f: any) => f.properties.cid).map((f: any) => [f.properties.cid, f]))

// Countries too small for Natural Earth 50m: capital coordinates.
const FALLBACK_CENTERS: Record<string, [number, number]> = { tv: [179.19, -8.52] }

const round = (n: number) => Math.round(n * 100) / 100
mkdirSync('public/flags', { recursive: true })
mkdirSync('public/topics/geography', { recursive: true })

const out = rows.map((r) => {
  const f: any = f110.get(r.id) ?? f50.get(r.id)
  if (!f && !FALLBACK_CENTERS[r.id]) throw new Error(`No geometry for ${r.id}`)
  copyFileSync(`node_modules/flag-icons/flags/4x3/${r.id}.svg`, `public/flags/${r.id}.svg`)
  const [lon, lat] = f ? geoCentroid(f) : FALLBACK_CENTERS[r.id]
  return {
    ...r,
    numeric: numericOf(r.id),
    flag: `/flags/${r.id}.svg`,
    center: [round(lon), round(lat)],
    ...(f110.has(r.id) ? {} : { small: true }),
  }
})

writeFileSync('public/topics/geography/countries.json', JSON.stringify(out))
writeFileSync('public/topics/geography/world.json', JSON.stringify(w110))
console.log(`countries: ${out.length}, small: ${out.filter((c) => c.small).map((c) => c.id).join(',')}`)
