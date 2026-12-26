// One globe for the whole app. Screens say where it sits; it glides between them.
import { gunzipSync } from 'fflate'
import { Globe, type Lean, type Place, type RGB } from '../globe/engine'
import { HUES, STATE_HUES, LOOKS, VIEWS, NORTH_AMERICA, mix } from '../globe/palette'
import data from '../globe/places.json'
import states from '../globe/us.json'
import { buildMesh, decode, type Mesh } from '../globe/mesh'
import { placeState, tally } from '../core/knowledge'
import { progress } from './progress.svelte'
import { settings, isDark } from './settings.svelte'

export const places = data as Place[]
export const indexOf = new Map(places.map((p, i) => [p.id, i]))
export const QUIZ_IDS = places.filter((p) => p.id).map((p) => p.id!)
/** How close to go so a country is easy to see: big ones stay back, small ones come right up. */
export const closeUp = (p: Place) => (p.dot && !p.id?.startsWith('us-') || !p.wide ? 4 : Math.min(6, Math.max(atlas().near, 14 / p.wide)))

export const WORLD_MODES = ['flags', 'type', 'capitals', 'find']

/** Something to know about a place. c: its colour in Progress. */
export type Skill = { id: string; label: string; plural: string; c: string }
const PLACE: Skill = { id: 'find', label: 'Place', plural: 'Places', c: 'good' }
/** The maps the globe can show. They share nothing: own places, own progress, own celebrations. */
type Atlas = { topic: string; places: Place[]; indexOf: Map<string | null, number>; ids: string[]; hues: Record<string, RGB>; modes: string[]; unit: string; near: number; title: string; whole: string; first: string; skills: Skill[] }
export const usPlaces = states as Place[]
export const ATLASES: Record<'geography' | 'us', Atlas> = {
  geography: { topic: 'geography', places, indexOf, ids: QUIZ_IDS, hues: HUES, modes: WORLD_MODES, unit: 'countries', near: 1.6, title: 'Your world', whole: 'Whole world', first: 'Africa',
    skills: [{ id: 'flags', label: 'Flag', plural: 'Flags', c: 'accent' }, { id: 'capitals', label: 'Capital', plural: 'Capitals', c: 'amber' }, PLACE] },
  us: { topic: 'us', places: usPlaces, indexOf: new Map(usPlaces.map((p, i) => [p.id, i])), ids: usPlaces.filter((p) => p.id).map((p) => p.id!), hues: STATE_HUES, modes: ['find'], unit: 'states', near: 2.6, title: 'Your states', whole: 'All states', first: 'West', skills: [PLACE] },
}
export type AtlasId = keyof typeof ATLASES
export const isAtlas = (t: string): t is AtlasId => t in ATLASES
let on: AtlasId = 'geography'
/** The map on the globe right now. */
export const atlas = () => ATLASES[on]

export const stage = $state<{ status: 'loading' | 'ready' | 'no-webgl' | 'failed'; shown: boolean; lean: Lean }>({ status: 'loading', shown: false, lean: 'up' })
export let globe: Globe | undefined
/** Countries won in the last round, waiting to be coloured in on Home. */
export const gained: string[] = []

let slot: HTMLElement | null = null
let ro: ResizeObserver | undefined

const look = () => LOOKS[isDark(settings.theme) ? 'dark' : 'light']
export function worldColour(id: string, now = Date.now()): RGB {
  const l = look(), a = atlas(), s = placeState(progress.data, a.topic, a.modes, id, now), h = a.hues[a.places[a.indexOf.get(id)!].group!]
  return s === 'known' || s === 'learning' ? h : s === 'fading' ? mix(h, l.faded, 0.42) : l.land
}

/** Colour the globe: your world, or all grey for the finding game. */
export function dress(kind: 'world' | 'plain', skip: string[] = []) {
  if (!globe) return
  const l = look(), now = Date.now()
  const a = atlas(), t = tally(progress.data, a.topic, a.modes, a.ids, now)
  globe.progress = t.have / a.ids.length
  globe.setTheme(l.t)
  globe.setColors((i) => { const { id, water } = a.places[i]; return water ? l.t.ocean : !id ? l.other : kind === 'plain' || skip.includes(id) ? l.land : worldColour(id, now) })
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
  const v = group && VIEWS[group]
  if (v) globe?.look(v[0], v[1], v[2])
  else if (on === 'us') globe?.look(...NORTH_AMERICA)
  else globe?.level(1)
}

function fit(glide: boolean) {
  if (!globe || !slot) return
  const r = slot.getBoundingClientRect()
  if (r.width < 40 || r.height < 40) return
  globe.setFrame({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.min(r.width, r.height) / 2 / 1.16 }, glide)
}

/** Svelte attachment: the globe rests inside this element while it is on screen. */
export function globeSlot(el: HTMLElement) {
  const glide = stage.shown
  slot = el; stage.shown = true
  fit(glide)
  const o = new ResizeObserver(() => { if (slot === el) fit(true) })
  o.observe(el)
  return () => {
    o.disconnect()
    // A new screen usually claims the globe in the same moment; hide it only if none did.
    queueMicrotask(() => { if (slot === el) { slot = null; stage.shown = false } })
  }
}

const meshes: Partial<Record<AtlasId, Mesh>> = {}
async function outlines(id: AtlasId) {
  const res = await fetch(`${import.meta.env.BASE_URL}topics/${id}/globe.bin`)
  if (!res.ok) throw new Error(String(res.status))
  const raw = gunzipSync(new Uint8Array(await res.arrayBuffer()))
  return new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1)
}

/** Try again once there's a connection, or the app is looked at again. */
function whenBack(again: () => void) {
  const go = () => { if (!navigator.onLine || document.hidden) return; removeEventListener('online', go); document.removeEventListener('visibilitychange', go); again() }
  addEventListener('online', go); document.addEventListener('visibilitychange', go)
}

/** Put a map on the globe. Screens wait for 'ready', so none ever draws on the wrong one. */
export async function useAtlas(id: AtlasId) {
  if (id === on) return
  const from = on
  on = id
  if (!globe) return // still opening: openGlobe picks this up
  if (stage.status !== 'no-webgl') stage.status = 'loading'
  try {
    meshes[from] ??= globe.mesh
    const mesh = (meshes[id] ??= buildMesh(decode(await outlines(id))))
    if (on !== id) return // switched back while loading
    globe.swap(ATLASES[id].places, mesh)
    if (id === 'us') globe.jump(...NORTH_AMERICA)
    dress('world')
    stage.status = 'ready'
  } catch (e) { console.error(e); if (on === id) { stage.status = 'failed'; whenBack(() => { if (on === id && stage.status === 'failed') { on = from; useAtlas(id) } }) } }
}

export async function openGlobe(canvas: HTMLCanvasElement) {
  try {
    let first = on, data = await outlines(first)
    if (first !== on) data = await outlines((first = on))
    const g = new Globe(canvas, atlas().places)
    g.setTheme(look().t)
    g.onLean = (d) => (stage.lean = d)
    g.load(data)
    globe = g
    if (first === 'us') g.jump(...NORTH_AMERICA)
    if (location.hostname === 'localhost') Object.assign(window, { __globe: g })
    const size = (dw?: number, dh?: number) => {
      const w = canvas.clientWidth, h = canvas.clientHeight, k = devicePixelRatio
      // Never trust a report smaller than the real screen: that is what makes a canvas look blurry.
      const ok = !!dw && !!dh && dw >= w * k - 2
      g.resize(w, ok ? dw : Math.round(w * k), ok ? dh : Math.round(h * k))
    }
    ro = new ResizeObserver((es) => { const d = es[0].devicePixelContentBoxSize?.[0]; size(d?.inlineSize, d?.blockSize) })
    try { ro.observe(canvas, { box: 'device-pixel-content-box' }) } catch { ro.observe(canvas) }
    fit(false); size()
    dress('world')
    stage.status = 'ready'
  } catch (e) {
    console.error(e)
    stage.status = (e as Error).message === 'no-webgl' ? 'no-webgl' : 'failed'
    if (stage.status === 'failed' && !globe) whenBack(() => openGlobe(canvas))
  }
}
