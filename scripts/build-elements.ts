// Builds public/topics/elements/{elements,manifest}.json from the table below. Facts, hand-written.
// Run: npx tsx scripts/build-elements.ts
import { mkdirSync, writeFileSync } from 'node:fs'

// How soon to learn it: 1 everyday, 2 heard of, 3 rare.
// symbol|name|family|soon|what it's known for|where an odd symbol comes from|other spellings
const TABLE = `
H|Hydrogen|non|1|Most common element in the universe
He|Helium|gas|1|Balloons
Li|Lithium|alk|1|Phone batteries
Be|Beryllium|ear|2|Space telescope mirrors
B|Boron|met|2|Heatproof glass
C|Carbon|non|1|Diamonds, pencils and all life
N|Nitrogen|non|1|Most of the air
O|Oxygen|non|1|What we breathe
F|Fluorine|hal|1|Toothpaste and non-stick pans
Ne|Neon|gas|1|Glowing red signs
Na|Sodium|alk|1|Half of table salt|Latin natrium
Mg|Magnesium|ear|1|Burns with a bright white flame
Al|Aluminium|oth|1|Cans, foil and planes||Aluminum
Si|Silicon|met|1|Computer chips and sand
P|Phosphorus|non|1|Matchboxes and DNA
S|Sulfur|non|1|Yellow, found at volcanoes||Sulphur
Cl|Chlorine|hal|1|Swimming pools and salt
Ar|Argon|gas|1|Fills old light bulbs
K|Potassium|alk|1|Bananas and fertiliser|Latin kalium
Ca|Calcium|ear|1|Bones, teeth and chalk
Sc|Scandium|tra|3|Strong, light bike frames
Ti|Titanium|tra|1|Hip implants and jet engines
V|Vanadium|tra|2|Toughens steel tools
Cr|Chromium|tra|1|Shiny car trim
Mn|Manganese|tra|1|Tough steel and batteries
Fe|Iron|tra|1|Steel, and the red in your blood|Latin ferrum
Co|Cobalt|tra|1|Blue glass and batteries
Ni|Nickel|tra|1|Coins and stainless steel
Cu|Copper|tra|1|Electrical wires|Latin cuprum
Zn|Zinc|tra|1|Stops steel rusting
Ga|Gallium|oth|2|Melts in your hand
Ge|Germanium|met|2|Fibre optics and night vision
As|Arsenic|met|1|A famous poison
Se|Selenium|non|2|Brazil nuts
Br|Bromine|hal|1|A dark red liquid
Kr|Krypton|gas|1|Bright photo flashes
Rb|Rubidium|alk|2|Atomic clocks
Sr|Strontium|ear|2|Red fireworks
Y|Yttrium|tra|3|White LED lights
Zr|Zirconium|tra|2|Fake diamonds and nuclear reactors
Nb|Niobium|tra|3|MRI magnets
Mo|Molybdenum|tra|2|Very strong steel
Tc|Technetium|tra|3|Medical scans
Ru|Ruthenium|tra|3|Hard-wearing electrical contacts
Rh|Rhodium|tra|2|Cleans car exhaust
Pd|Palladium|tra|2|Cleans car exhaust, makes white gold
Ag|Silver|tra|1|Jewellery and mirrors|Latin argentum
Cd|Cadmium|tra|2|Old rechargeable batteries
In|Indium|oth|2|Touchscreens
Sn|Tin|oth|1|Food cans and solder|Latin stannum
Sb|Antimony|met|2|Makes plastic hard to burn|Latin stibium
Te|Tellurium|met|3|Solar panels
I|Iodine|hal|1|Added to table salt
Xe|Xenon|gas|2|Bright car headlights
Cs|Caesium|alk|2|Defines the length of a second||Cesium
Ba|Barium|ear|2|Green fireworks
La|Lanthanum|lan|3|Camera lenses
Ce|Cerium|lan|3|Sparks from lighters
Pr|Praseodymium|lan|3|Welders' goggles
Nd|Neodymium|lan|2|The strongest magnets
Pm|Promethium|lan|3|Radioactive, almost none on Earth
Sm|Samarium|lan|3|Heatproof magnets
Eu|Europium|lan|3|Glows in euro banknotes
Gd|Gadolinium|lan|3|Makes MRI scans clearer
Tb|Terbium|lan|3|Green light in old screens
Dy|Dysprosium|lan|3|Electric car motors
Ho|Holmium|lan|3|Named after Stockholm
Er|Erbium|lan|3|Boosts the signal in fibre internet
Tm|Thulium|lan|3|Portable X-ray machines
Yb|Ytterbium|lan|3|Very precise clocks
Lu|Lutetium|lan|3|Named after Paris
Hf|Hafnium|tra|3|Nuclear control rods
Ta|Tantalum|tra|2|Tiny parts in phones
W|Tungsten|tra|1|Old light bulb filaments|German wolfram|Wolfram
Re|Rhenium|tra|3|Jet engine blades
Os|Osmium|tra|2|The densest element
Ir|Iridium|tra|2|Dust from the dinosaur asteroid
Pt|Platinum|tra|1|Wedding rings and clean car exhaust
Au|Gold|tra|1|Never rusts or tarnishes|Latin aurum
Hg|Mercury|tra|1|A liquid metal, once in thermometers|Latin hydrargyrum
Tl|Thallium|oth|2|Once sold as rat poison
Pb|Lead|oth|1|Car batteries|Latin plumbum
Bi|Bismuth|oth|2|Rainbow crystals
Po|Polonium|oth|2|Found by Marie Curie, named after Poland
At|Astatine|hal|3|Rarest natural element on Earth
Rn|Radon|gas|2|Radioactive gas that seeps into homes
Fr|Francium|alk|3|Named after France
Ra|Radium|ear|2|Once made watch dials glow
Ac|Actinium|act|3|Glows blue in the dark
Th|Thorium|act|2|Named after Thor
Pa|Protactinium|act|3|Rare, toxic and radioactive
U|Uranium|act|1|Nuclear power
Np|Neptunium|act|3|Named after Neptune
Pu|Plutonium|act|1|Nuclear bombs and space probes
Am|Americium|act|2|Smoke detectors
Cm|Curium|act|3|Named after Marie and Pierre Curie
Bk|Berkelium|act|3|Named after Berkeley, California
Cf|Californium|act|3|Helps start nuclear reactors
Es|Einsteinium|act|2|Named after Albert Einstein
Fm|Fermium|act|3|Named after Enrico Fermi
Md|Mendelevium|act|3|Named after Mendeleev, who made the table
No|Nobelium|act|3|Named after Alfred Nobel
Lr|Lawrencium|act|3|Named after Ernest Lawrence
Rf|Rutherfordium|tra|3|Named after Ernest Rutherford
Db|Dubnium|tra|3|Named after Dubna, Russia
Sg|Seaborgium|tra|3|Named after Glenn Seaborg
Bh|Bohrium|tra|3|Named after Niels Bohr
Hs|Hassium|tra|3|Named after Hesse, Germany
Mt|Meitnerium|tra|3|Named after Lise Meitner
Ds|Darmstadtium|tra|3|Named after Darmstadt, Germany
Rg|Roentgenium|tra|3|Named after Röntgen, who found X-rays
Cn|Copernicium|tra|3|Named after Copernicus
Nh|Nihonium|oth|3|Named after Japan (Nihon)
Fl|Flerovium|oth|3|Named after a Russian lab
Mc|Moscovium|oth|3|Named after the Moscow region
Lv|Livermorium|oth|3|Named after Livermore, California
Ts|Tennessine|hal|3|Named after Tennessee
Og|Oganesson|gas|3|Named after Yuri Oganessian
`
const FAMILY: Record<string, string> = { non: 'Nonmetals', gas: 'Noble gases', hal: 'Halogens', alk: 'Alkali metals', ear: 'Alkaline earths', tra: 'Transition metals', oth: 'Other metals', met: 'Metalloids', lan: 'Lanthanides', act: 'Actinides' }

/** Column (1-18) and row on the usual table. The two long rows sit a little below the rest. */
function spot(n: number): [number, number] {
  if (n >= 57 && n <= 71) return [n - 54, 8.4]
  if (n >= 89 && n <= 103) return [n - 86, 9.4]
  const ends = [2, 10, 18, 36, 54, 86, 118], row = ends.findIndex((e) => n <= e) + 1, k = n - (ends[row - 2] ?? 0), left = ends[row - 1] - n
  // The first two sit on the left; everything else counts back from the right-hand edge.
  return [k <= (row === 1 ? 1 : 2) ? k : 18 - left, row]
}
const rows = TABLE.trim().split('\n').map((l, i) => {
  const [symbol, name, f, tier, note, from, alts] = l.split('|')
  if (!FAMILY[f]) throw new Error(l)
  return { id: `el-${symbol.toLowerCase()}`, name, symbol, number: i + 1, group: FAMILY[f], tier: Number(tier), note, ...(from && { from }), altNames: alts ? alts.split(';') : [], center: spot(i + 1) }
})
mkdirSync('public/topics/elements', { recursive: true })
writeFileSync('public/topics/elements/elements.json', JSON.stringify(rows))
writeFileSync('public/topics/elements/manifest.json', JSON.stringify({
  id: 'elements', name: 'Elements', itemsFile: 'elements.json', groups: Object.values(FAMILY),
  modes: [
    { id: 'symbols', mode: 'choice-quiz', label: 'Symbols', prompt: 'symbol', answer: 'name' },
    { id: 'type', mode: 'type-answer', label: 'Type the name', prompt: 'symbol', answer: 'name' },
    { id: 'find', mode: 'globe-find', label: 'Find on the table' },
  ],
}, null, 2) + '\n')
console.log(rows.length, 'elements')
