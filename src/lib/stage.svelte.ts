// One globe for the whole app. Screens say where it sits; it glides between them.
import { untrack } from 'svelte'
import { Globe, type Frame, type Lean, type Place, type RGB } from '../globe/engine'
import { Table, type Cell } from '../globe/table'
import topics from 'virtual:topics'
import { canAsk } from '../core/round'
import { landmarks, placed, learned, COURSES } from '../core/lessons'
import { HUES, STATE_HUES, FAMILY_HUES, LOOKS, VIEWS, NORTH_AMERICA, mix } from '../globe/palette'
import data from '../globe/places.json'
import states from '../globe/us.json'
import type { Mesh } from '../globe/mesh'
import { meshFor, meshNow } from './meshes'
import { placeState, tally } from '../core/knowledge'
import { progress } from './progress.svelte'
import { settings, isDark } from './settings.svelte'

export const places = data as Place[]
export const indexOf = new Map(places.map((p, i) => [p.id, i]))
export const QUIZ_IDS = places.filter((p) => p.id).map((p) => p.id!)
/** How close to go so a country is easy to see: big ones stay back, small ones come right up. */
export const closeUp = (p: Place) => (atlas().flat ? 2.5 : p.dot && !p.id?.startsWith('us-') || !p.wide ? 4 : Math.min(6, Math.max(atlas().near, 14 / p.wide)))

export const WORLD_MODES = ['flags', 'type', 'capitals', 'find', 'outlines']

/** Something to know about a place. c: its colour in Progress. */
export type Skill = { id: string; label: string; plural: string; c: string }
const PLACE: Skill = { id: 'find', label: 'Place', plural: 'Places', c: 'good' }
/** What the globe can show, and the periodic table. They share nothing: own places, own progress, own celebrations. */
type Atlas = { topic: string; places: Place[]; indexOf: Map<string | null, number>; ids: string[]; hues: Record<string, RGB>; modes: string[]; unit: string; one: string; near: number; title: string; whole: string; first: string; skills: Skill[]; flat?: boolean }
export const usPlaces = states as Place[]
export const elements = topics.elements.items as unknown as (Cell & { group: string; note: string; from?: string })[]
export const ATLASES: Record<'geography' | 'us' | 'elements', Atlas> = {
  geography: { topic: 'geography', places, indexOf, ids: QUIZ_IDS, hues: HUES, modes: WORLD_MODES, unit: 'countries', one: 'country', near: 1.6, title: 'Your world', whole: 'Whole world', first: 'Africa',
    skills: [{ id: 'flags', label: 'Flag', plural: 'Flags', c: 'accent' }, { id: 'capitals', label: 'Capital', plural: 'Capitals', c: 'amber' }, PLACE, { id: 'outlines', label: 'Shape', plural: 'Shapes', c: 'violet' }] },
  us: { topic: 'us', places: usPlaces, indexOf: new Map(usPlaces.map((p, i) => [p.id, i])), ids: usPlaces.filter((p) => p.id).map((p) => p.id!), hues: STATE_HUES, modes: ['find'], unit: 'states', one: 'state', near: 2.6, title: 'Your states', whole: 'All states', first: 'West', skills: [PLACE] },
  elements: { topic: 'elements', flat: true, places: elements, indexOf: new Map(elements.map((p, i) => [p.id, i])), ids: elements.map((p) => p.id!), hues: FAMILY_HUES, modes: ['symbols', 'type', 'find'], unit: 'elements', one: 'element', near: 2.5, title: 'Your elements', whole: 'All elements', first: 'Nonmetals',
    skills: [{ id: 'symbols', label: 'Symbol', plural: 'Symbols', c: 'accent' }, PLACE] },
}
export type AtlasId = keyof typeof ATLASES
export const isAtlas = (t: string): t is AtlasId => t in ATLASES
let on: AtlasId = 'geography'
/** The ones that can be asked this way: some countries have no outline to show. */
export const askable = (ids: string[], mode: string) => ids.filter((id) => canAsk(id, mode))
/** The map on show right now. */
export const atlas = () => ATLASES[on]

export const stage = $state<{ status: 'loading' | 'ready' | 'no-webgl' | 'failed'; shown: boolean; lean: Lean; flat: boolean }>({ status: 'loading', shown: false, lean: 'up', flat: false })
/** Whichever board is on show: the globe or the table. */
export let globe: Globe | Table | undefined
let ball: Globe | undefined, table: Table | undefined
/** How the globe is doing while the table is on show, and which map it holds. */
let ballStatus: typeof stage.status = 'loading', held: AtlasId = 'geography'
const setBall = (s: typeof stage.status) => { ballStatus = s; if (!atlas().flat) stage.status = s }
/** Countries won in the last round, waiting to be coloured in on Home. */
export const gained: string[] = []

let slot: HTMLElement | null = null

const look = () => LOOKS[isDark(settings.theme) ? 'dark' : 'light']
export function worldColour(id: string, now = Date.now(), l = look()): RGB {
  const a = atlas(), s = placeState(progress.data, a.topic, a.modes, id, now), h = a.hues[a.places[a.indexOf.get(id)!].group!]
  return s === 'known' || s === 'learning' ? h : s === 'fading' ? mix(h, l.faded, 0.42) : l.land
}

/** Colour the globe: your world, or all grey for the finding game. */
export function dress(kind: 'world' | 'plain', skip: string[] = []) {
  if (!globe) return
  const l = look(), now = Date.now()
  const a = atlas(), t = tally(progress.data, a.topic, a.modes, a.ids, now)
  globe.progress = t.have / a.ids.length
  globe.setTheme(l.t)
  if (globe instanceof Table) {
    // Finding: families keep a hint of colour, but nothing says what it is.
    const blank = kind === 'plain', own = (id: string) => { const c = worldColour(id, now, l); return c === l.land ? l.t.tick : c }
    globe.labels = !blank
    globe.setColors((i) => { const { id, group } = a.places[i]; return blank || skip.includes(id!) ? (blank ? mix(a.hues[group!], l.t.tick, 0.38) : l.t.tick) : own(id!) })
    return
  }
  globe.setColors((i) => { const { id, water } = a.places[i]; return water ? l.t.ocean : !id ? l.other : kind === 'plain' || skip.includes(id) ? l.land : worldColour(id, now, l) })
}

/** Meeting one: everything around it is labelled. */
export function showAll() { if (globe instanceof Table) globe.mark(new Map(elements.map((e, i) => [i, e.symbol]))) }
/** Finding: elements you know stay labelled, as something to go by. */
export function showLandmarks(target: string) {
  if (!(globe instanceof Table)) return
  const see = landmarks(elements as { id: string; center: [number, number] }[], progress.data, target, Date.now(), Math.random)
  globe.mark(new Map(elements.flatMap((e, i) => (see.has(e.id!) ? [[i, e.symbol] as [number, string]] : []))))
}
/** Names shown on the globe during a lesson. main: one of the group. ask: the one in question. near: a neighbour, for bearings. */
export type Label = { id: string; text: string; kind: 'main' | 'ask' | 'near' }
export const labels = $state<{ list: Label[] }>({ list: [] })
export const label = (id: string, kind: Label['kind']) => { const p = placeOf(id); if (!stage.flat && !labels.list.some((l) => l.id === id && l.kind === kind)) labels.list = [...labels.list.filter((l) => l.id !== id), { id, text: p.name, kind }] }
const placeOf = (id: string) => { const a = atlas(); return a.places[a.indexOf.get(id)!] }
/** A lesson: the group in full colour, the rest faint, and the empty ones waiting for a name. near: what to name around them. */
export function lessonBoard(group: string[], holes: string[], ask: string | null, near: string[] = []) {
  if (!globe) return
  const l = look(), a = atlas(), at = (id: string) => a.indexOf.get(id)!
  globe.setTheme(l.t); globe.select(-1)
  if (globe instanceof Table) {
    globe.labels = false
    globe.setColors((i) => { const e = elements[i], h = FAMILY_HUES[e.group]; return group.includes(e.id!) ? h : mix(h, l.t.tick, 0.2) })
    const marks = new Map(elements.flatMap((e, i) => (holes.includes(e.id!) ? [] : [[i, e.symbol] as [number, string]])))
    if (ask) marks.set(at(ask), '?')
    globe.mark(marks, holes.map(at))
    return
  }
  const asked: RGB = isDark(settings.theme) ? [236, 241, 247] : [40, 50, 66], open = mix(asked, l.land, 0.42)
  globe.setColors((i) => { const { id, group: g, water } = a.places[i]; return water ? l.t.ocean : !id ? l.other : id === ask ? asked : holes.includes(id) ? open : group.includes(id) ? a.hues[g!] : l.land })
  // A speck needs its marker swollen to be seen at all.
  if (ask && a.places[at(ask)].dot) { globe.paint(at(ask), asked); globe.select(at(ask)) }
  labels.list = [...(ask ? [{ id: ask, text: '?', kind: 'ask' as const }] : []), ...group.filter((id) => !holes.includes(id)).map((id) => ({ id, text: placeOf(id).name, kind: 'main' as const })), ...near.map((id) => ({ id, text: placeOf(id).name, kind: 'near' as const }))]
}
/** What lessons have taught you so far, and nothing from playing. The new ones start grey, ready to colour in. */
export function lessonWorld(fresh: string[]) {
  if (!globe) return
  const l = look(), a = atlas(), had = (id: string | null) => !!id && placed(progress.data, id) && !fresh.includes(id)
  globe.setTheme(l.t); globe.select(-1); labels.list = []
  if (globe instanceof Table) { globe.labels = true; globe.setColors((i) => { const e = elements[i]; return had(e.id) ? FAMILY_HUES[e.group] : l.t.tick }); return }
  globe.progress = learned(progress.data, COURSES[on]) / a.ids.length
  globe.setColors((i) => { const { id, group: g, water } = a.places[i]; return water ? l.t.ocean : !id ? l.other : had(id) ? a.hues[g!] : l.land })
}
/** Close in on these, or for elements the whole table. */
export function lessonView(ids: string[], whole = false) {
  const a = atlas(), is = ids.map((id) => a.indexOf.get(id)!)
  if (globe instanceof Table) { if (whole) globe.level(1); else globe.show(is, 3.4) } else globe?.show(is, 13)
}

const START_KEY = 'study.start.v1'
try { const g = localStorage.getItem(START_KEY); if (g && HUES[g]) ATLASES.geography.first = g } catch { /* default */ }
/** Begin with this continent. */
export function startIn(g: string) { ATLASES.geography.first = g; try { localStorage.setItem(START_KEY, g) } catch { /* fine */ } }

/** The region to learn next: the one furthest along that still has places you haven't started. */
export function nextRegion(id: AtlasId): string {
  const now = Date.now(), a = ATLASES[id], groups = [a.first, ...Object.keys(a.hues).filter((g) => g !== a.first)]
  let best = a.first, top = -1
  for (const g of groups) {
    const ids = a.places.filter((p) => p.group === g).map((p) => p.id!), t = tally(progress.data, a.topic, a.modes, ids, now)
    const done = t.have / ids.length
    if (done < 1 && done > top) { best = g; top = done }
  }
  return best
}

export function viewGroup(group: string | null) {
  if (globe instanceof Table) { group ? globe.show(elements.flatMap((e, i) => (e.group === group ? [i] : []))) : globe.level(1); return }
  const v = group && VIEWS[group]
  if (v) globe?.look(v[0], v[1], v[2])
  else if (on === 'us') globe?.look(...NORTH_AMERICA)
  else globe?.level(1)
}

function fit(glide: boolean) {
  if (!globe || !slot) return
  const r = slot.getBoundingClientRect()
  if (r.width < 40 || r.height < 40) return
  globe.setFrame({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 / 1.16, w: Math.max(r.width, Math.min(innerWidth - 32, r.height * 1.7)), h: r.height } as Frame, glide)
}

/** Svelte attachment: the globe rests inside this element while it is on screen. */
export function globeSlot(el: HTMLElement) {
  // Untracked: this sets the very thing it reads, so watching it would go round for ever.
  const glide = untrack(() => stage.shown)
  slot = el; stage.shown = true
  fit(glide)
  const o = new ResizeObserver(() => { if (slot === el) fit(true) })
  o.observe(el)
  return () => {
    o.disconnect()
    // A new screen usually claims the globe in the same moment; hide it only if none did.
    queueMicrotask(() => { if (slot === el) { slot = null; stage.shown = false; table?.rest() } })
  }
}

/** Try again once there's a connection, or the app is looked at again. */
function whenBack(again: () => void) {
  const go = () => { if (!navigator.onLine || document.hidden) return; removeEventListener('online', go); document.removeEventListener('visibilitychange', go); again() }
  addEventListener('online', go); document.addEventListener('visibilitychange', go)
}

/** Put a map on show. Screens wait for 'ready', so none ever draws on the wrong one. */
export function useAtlas(id: AtlasId) {
  if (id === on) return
  on = id
  stage.flat = !!ATLASES[id].flat; stage.lean = 'up'
  globe = stage.flat ? table : ball
  if (stage.flat) { if (table) { table.level(1); ready() } else stage.status = 'loading' }
  else if (!ball) stage.status = ballStatus // still opening: openGlobe picks this up
  else if (held === id) { ball.level(); ready() }
  else load(id as GlobeId)
}
function ready() { fit(false); dress('world'); stage.status = 'ready' }
type GlobeId = Exclude<AtlasId, 'elements'>
function put(id: GlobeId, mesh: Mesh) {
  ball!.swap(ATLASES[id].places, mesh); held = id
  if (id === 'us') ball!.jump(...NORTH_AMERICA)
  ready()
}
async function load(id: GlobeId) {
  if (!ball) return
  const now = meshNow(id)
  if (now) return put(id, now) // already prepared: no gap at all
  stage.status = 'loading'
  try {
    const mesh = await meshFor(id)
    if (on === id) put(id, mesh) // unless switched away while loading
  } catch (e) { console.error(e); if (on === id) { stage.status = 'failed'; whenBack(() => { if (on === id && stage.status === 'failed') load(id) }) } }
}

/** Keep a canvas at the screen's exact pixels. */
function sharp(canvas: HTMLCanvasElement, board: Globe | Table) {
  const size = (dw?: number, dh?: number) => {
    const w = canvas.clientWidth, h = canvas.clientHeight, k = devicePixelRatio
    // Never trust a report smaller than the real screen: that is what makes a canvas look blurry.
    const ok = !!dw && !!dh && dw >= w * k - 2
    board.resize(w, ok ? dw : Math.round(w * k), ok ? dh : Math.round(h * k))
  }
  const o = new ResizeObserver((es) => { const d = es[0].devicePixelContentBoxSize?.[0]; size(d?.inlineSize, d?.blockSize) })
  try { o.observe(canvas, { box: 'device-pixel-content-box' }) } catch { o.observe(canvas) }
  size()
}

export function openTable(canvas: HTMLCanvasElement) {
  table = new Table(canvas, elements)
  sharp(canvas, table)
  if (import.meta.env.DEV || location.hostname === 'localhost') Object.assign(window, { __table: table })
  if (stage.flat) { globe = table; ready() }
  // The labels are drawn, so draw them again once the font is in.
  document.fonts?.load('700 20px Inter').then(() => { if (table) { table.fonts++; table.setTheme(look().t) } }).catch(() => {})
}

/** The table at rest, with no glide: for a screen that has plenty moving already. */
export const restTable = () => table?.rest()

const wanted = (): GlobeId => (atlas().flat ? 'geography' : (on as GlobeId))
// Start on the surface straight away, alongside everything else.
meshFor(/^#\/(states?|round\/us)\b/.test(location.hash) ? 'us' : 'geography').catch(() => { /* openGlobe deals with it */ })

/** When things are quiet, get what's likely next ready. */
function ahead() {
  const go = () => { for (const id of ['geography', 'us'] as const) meshFor(id).catch(() => {}); import('../globe/shapes.json').catch(() => {}) }
  setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 4000 }) : go()), 1500)
}

export async function openGlobe(canvas: HTMLCanvasElement) {
  try {
    let first = wanted(), mesh = await meshFor(first)
    if (first !== wanted()) mesh = await meshFor((first = wanted()))
    const g = new Globe(canvas, ATLASES[first].places)
    g.setTheme(look().t)
    g.onLean = (d) => { if (!stage.flat) stage.lean = d }
    g.load(mesh)
    ball = g; held = first
    if (first === 'us') g.jump(...NORTH_AMERICA)
    if (location.hostname === 'localhost') Object.assign(window, { __globe: g })
    sharp(canvas, g)
    ballStatus = 'ready'
    ahead()
    if (stage.flat) return
    globe = g
    if (held !== on) load(on as GlobeId); else ready()
  } catch (e) {
    console.error(e)
    setBall((e as Error).message === 'no-webgl' ? 'no-webgl' : 'failed')
    if (ballStatus === 'failed' && !ball) whenBack(() => openGlobe(canvas))
  }
}
