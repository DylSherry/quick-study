// Learning where elements sit, a few neighbours at a time. Plain data and rules, no UI.
import { isDue, isYours, itemState, urgency } from './knowledge'
import type { ProgressMap } from './progressStore'
import { WORLD_LESSONS, STATE_LESSONS } from './courses'

export type Lesson = { title: string; ids: string[]; clue: string; part?: string }
// title | symbols | a true fact about where they sit
const TABLE = `
The very start|H He Li Be|The first four. H and He sit alone in the top corners.
Building blocks of life|B C N O|Row two, left to right: 5, 6, 7, 8.
Around the corner|F Ne Na Mg|Row two ends at neon. Sodium starts row three.
Foil to volcanoes|Al Si P S|Right under B, C, N and O.
The first twenty|Cl Ar K Ca|Row three ends at argon. Potassium starts row four.
Iron and friends|Cr Mn Fe Co|The middle of the first long row. Iron is number 26.
Coins and wires|Ni Cu Zn Ga|Straight after cobalt: 28 to 31.
Gold's row|Pt Au Hg Tl Pb|Gold sits below silver, and lead below tin.
Silver's row|Pd Ag Cd In Sn|Silver sits below copper and above gold.
Salt makers|F Cl Br I At|One column, second from the right. They form salts.
Glowing gases|Ne Ar Kr Xe Rn|The far right column. Gases that barely react.
First column|Li Na K Rb Cs|The far left column. Soft metals that react with water.
Second column|Be Mg Ca Sr Ba|The second column, beside the soft metals.
Titanium's corner|Sc Ti V Cr|The first long row, straight after calcium.
Chips and poison|Ge As Se Br Kr|Row four ends here, at krypton.
Heavy and hard|Hf Ta W Re|Row six. Tungsten melts hotter than any other metal.
The densest|Os Ir Pt Au|Osmium and iridium are the two densest elements.
Strong steel|Y Zr Nb Mo|Right under Sc, Ti, V and Cr.
Clean exhausts|Tc Ru Rh Pd|Right under Mn, Fe, Co and Ni.
Tin to xenon|Sn Sb Te I Xe|Row five ends here. Iodine sits below bromine.
Lead to radon|Pb Bi Po At Rn|Right under Sn, Sb, Te, I and Xe.
Nuclear fuel|Th Pa U Np Pu|U, Np and Pu follow Uranus, Neptune and Pluto.
Bottom left|Fr Ra Ac|Row seven starts here. Actinium leads the bottom strip.
Strong magnets|La Ce Pr Nd|The top strip starts here, at 57.
Glowing banknotes|Pm Sm Eu Gd|The middle of the top strip: 61 to 64.
Motors and fibre|Tb Dy Ho Er|Terbium and erbium are named after Ytterby, in Sweden.
End of the top strip|Tm Yb Lu|The top strip ends here, at 71.
Smoke detectors|Am Cm Bk Cf Es|Americium sits right under europium.
End of the bottom strip|Fm Md No Lr|The bottom strip ends here. All named after scientists.
Atom splitters|Rf Db Sg Bh|Right under Hf, Ta, W and Re.
Named after places|Hs Mt Ds Rg|Right under Os, Ir, Pt and Au.
Nearly there|Cn Nh Fl Mc|Right under Hg, Tl, Pb and Bi.
The last three|Lv Ts Og|The table ends here, at 118.
`
export const idOf = (symbol: string) => `el-${symbol.toLowerCase()}`
export const LESSONS: Lesson[] = TABLE.trim().split('\n').map((l) => { const [title, s, clue] = l.split('|'); return { title, ids: s.split(' ').map(idOf), clue } })

/** Lessons keep their own record. They never add to the elements you've discovered, and playing never finishes a lesson. */
export const lessonKey = (id: string) => `lessons/place/${id}`
export const placed = (p: ProgressMap, id: string) => (p[lessonKey(id)]?.right ?? 0) > 0
export const COURSES = { geography: WORLD_LESSONS, us: STATE_LESSONS, elements: LESSONS }
export const learned = (p: ProgressMap, course = LESSONS) => new Set(course.flatMap((l) => l.ids).filter((id) => placed(p, id))).size
/** Finished once you have placed every element in it. */
export const isDone = (p: ProgressMap, l: Lesson) => l.ids.every((id) => placed(p, id))
/** The order to take them in: the part of the world you chose to start with, then the rest as listed. */
export const order = (course: Lesson[], first?: string) => { const all = course.map((_, i) => i); return [...all.filter((i) => course[i].part === first), ...all.filter((i) => course[i].part !== first)] }
/** The first one not finished, or -1. */
export const nextLesson = (p: ProgressMap, course = LESSONS, first?: string) => order(course, first).find((i) => !isDone(p, course[i])) ?? -1

/** gap: which one goes here? place: tap where it goes. mix: the same, among others and with older ones. */
export type Step = { stage: 'look' | 'gap' | 'place' | 'mix'; id: string; hide: string[]; old?: boolean }
const shuffle = <T>(a: T[], rng: () => number) => a.map((v) => [rng(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])

/** Earlier elements worth bringing back: the ones closest to being forgotten first. */
export function comeback(n: number, progress: ProgressMap, now: number, rng: () => number, count = 3, course = LESSONS): string[] {
  // Stay in the same part of the world, or the globe would have to jump about.
  const own = course[n].ids, before = [...new Set(course.filter((l, i) => i !== n && (course === LESSONS ? i < n : l.part === course[n].part)).flatMap((l) => l.ids))].filter((id) => !own.includes(id) && placed(progress, id))
  const need = (id: string) => { const p = progress[lessonKey(id)]; return isDue(p, now) ? 1 + urgency(p, now) : 0 }
  return shuffle(before, rng).sort((a, b) => need(b) - need(a)).slice(0, count)
}

/** Look, then gaps that grow from one to all, then placing them, then a mix. */
export function buildLesson(ids: string[], old: string[], decoys: string[], rng: () => number): Step[] {
  const g = shuffle(ids, rng), p = shuffle(ids, rng)
  // Don't end one part and start the next with the same element.
  if (p[0] === g[g.length - 1]) p.push(p.shift()!)
  const m = shuffle([...ids.map((id) => ({ id, old: false })), ...old.map((id) => ({ id, old: true }))], rng)
  if (m[0].id === p[p.length - 1]) m.push(m.shift()!)
  const all = [...ids, ...old, ...decoys.filter((d) => !ids.includes(d) && !old.includes(d))]
  return [
    { stage: 'look', id: ids[0], hide: [] },
    ...g.map((id, i): Step => ({ stage: 'gap', id, hide: i === 0 ? [id] : i < 3 && ids.length > 3 ? [g[1], g[2]] : ids })),
    ...p.map((id): Step => ({ stage: 'place', id, hide: ids })),
    ...m.map((x): Step => ({ stage: 'mix', id: x.id, hide: all, old: x.old })),
  ]
}
/** A miss comes round again at the end of its part, until it's right. */
export function again(steps: Step[], at: number): Step[] {
  const s = steps[at], end = steps.findLastIndex((x) => x.stage === s.stage)
  return [...steps.slice(0, end + 1), s, ...steps.slice(end + 1)]
}

type Spot = { id: string; center: [number, number] }
/** Always worth seeing, even before you've learned anything. */
const ANCHORS = ['H', 'He', 'C', 'Na', 'Fe', 'Ag', 'Au', 'U'].map(idOf)
/**
 * What stays labelled while you look for something: everything you've played or learned, less a few. The hidden ones include
 * the target's nearest known neighbours, so an empty square never gives the answer away.
 */
export function landmarks(spots: Spot[], progress: ProgressMap, target: string, now: number, rng: () => number): Set<string> {
  const known = spots.filter((s) => s.id !== target && (ANCHORS.includes(s.id) || placed(progress, s.id) || ['symbols', 'type', 'find'].some((m) => isYours(itemState(progress[`elements/${m}/${s.id}`], now)))))
  const [x, y] = spots.find((s) => s.id === target)!.center
  const near = [...known].sort((a, b) => Math.hypot(a.center[0] - x, a.center[1] - y) - Math.hypot(b.center[0] - x, b.center[1] - y))
  const out = new Set(known.length > 4 ? near.slice(0, 1) .map((s) => s.id) : [])
  for (const s of shuffle(known.filter((k) => !out.has(k.id)), rng).slice(0, Math.floor(known.length * 0.2))) out.add(s.id)
  return new Set(known.map((s) => s.id).filter((id) => !out.has(id)))
}

/**
 * Version 1.16 counted lessons as playing. A finished lesson shows up as its whole group first found within minutes of each
 * other, after that version came out: those move to the lesson record. Ones asked again since stay as played too.
 * Null if there is nothing to move.
 */
export function splitLessons(p: ProgressMap, since: number): ProgressMap | null {
  const out = { ...p }
  let moved = false
  for (const l of LESSONS) {
    const r = l.ids.map((id) => p[`elements/find/${id}`]), t = r.map((x) => x?.lastRight ?? 0)
    if (!r.every((x) => x && x.right > 0) || Math.min(...t) < since || Math.max(...t) - Math.min(...t) > 6 * 60_000) continue
    moved = true
    l.ids.forEach((id, i) => { out[lessonKey(id)] = r[i]; if (r[i].seen === 1) delete out[`elements/find/${id}`] })
  }
  return moved ? out : null
}
