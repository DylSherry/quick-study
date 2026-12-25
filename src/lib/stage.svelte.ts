// One globe for the whole app. Screens say where it sits; it glides between them.
import { gunzipSync } from 'fflate'
import { Globe, type Lean, type Place, type RGB } from '../globe/engine'
import { HUES, LOOKS, VIEWS, mix } from '../globe/palette'
import data from '../globe/places.json'
import { placeState, tally } from '../core/knowledge'
import { progress } from './progress.svelte'
import { settings, isDark } from './settings.svelte'

export const places = data as Place[]
export const indexOf = new Map(places.map((p, i) => [p.id, i]))
export const QUIZ_IDS = places.filter((p) => p.id).map((p) => p.id!)
/** How close to go so a country is easy to see: big ones stay back, small ones come right up. */
export const closeUp = (p: Place) => (p.dot || !p.wide ? 4 : Math.min(6, Math.max(1.6, 14 / p.wide)))

export const WORLD_MODES = ['flags', 'type', 'capitals', 'find']

export const stage = $state<{ status: 'loading' | 'ready' | 'no-webgl' | 'failed'; shown: boolean; lean: Lean }>({ status: 'loading', shown: false, lean: 'up' })
export let globe: Globe | undefined
/** Countries won in the last round, waiting to be coloured in on Home. */
export const gained: string[] = []

let slot: HTMLElement | null = null
let ro: ResizeObserver | undefined

const look = () => LOOKS[isDark(settings.theme) ? 'dark' : 'light']
export function worldColour(id: string, now = Date.now()): RGB {
  const l = look(), s = placeState(progress.data, 'geography', WORLD_MODES, id, now), h = HUES[places[indexOf.get(id)!].group!]
  return s === 'known' ? h : s === 'fading' || s === 'learning' ? mix(h, l.faded, 0.42) : l.land
}

/** Colour the globe: your world, or all grey for the finding game. */
export function dress(kind: 'world' | 'plain', skip: string[] = []) {
  if (!globe) return
  const l = look(), now = Date.now()
  const t = tally(progress.data, 'geography', WORLD_MODES, QUIZ_IDS, now)
  globe.progress = t.have / QUIZ_IDS.length
  globe.soon = (t.have + t.coming) / QUIZ_IDS.length
  globe.setTheme(l.t)
  globe.setColors((i) => { const id = places[i].id; return !id ? l.other : kind === 'plain' || skip.includes(id) ? l.land : worldColour(id, now) })
}

/** The continent to learn next: the one furthest along that still has countries you haven't started. */
export function nextRegion(): string {
  const now = Date.now()
  let best = 'Africa', top = -1
  for (const g of Object.keys(HUES)) {
    const ids = places.filter((p) => p.group === g).map((p) => p.id!), t = tally(progress.data, 'geography', WORLD_MODES, ids, now)
    const done = (t.have + t.coming) / ids.length
    if (done < 1 && done > top) { best = g; top = done }
  }
  return best
}

export function viewGroup(group: string | null) {
  const v = group && VIEWS[group]
  if (v) globe?.look(v[0], v[1], v[2])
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

export async function openGlobe(canvas: HTMLCanvasElement) {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}topics/geography/globe.bin`)
    if (!res.ok) throw new Error(String(res.status))
    const raw = gunzipSync(new Uint8Array(await res.arrayBuffer()))
    const g = new Globe(canvas, places)
    g.setTheme(look().t)
    g.onLean = (d) => (stage.lean = d)
    g.load(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1))
    globe = g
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
  }
}
