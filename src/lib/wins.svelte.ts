import { isYours, placeState, placeLevel, type Level } from '../core/knowledge'
import { winsOf, worthShowing, COUNTS, STATE_COUNTS } from '../core/wins'
import { ATLASES, QUIZ_IDS, WORLD_MODES, type AtlasId } from './stage.svelte'
import { progress } from './progress.svelte'

const RUN_KEY = 'study.run.v1'
const KEYS: Record<AtlasId, string> = { geography: 'study.wins.v1', us: 'study.wins.us.v1' }
const now = (id: AtlasId) => {
  const a = ATLASES[id], quiz = a.places.filter((p) => p.id).map((p) => ({ id: p.id!, group: p.group! }))
  return winsOf(quiz, new Set(a.ids.filter((x) => isYours(placeState(progress.data, a.topic, a.modes, x, Date.now())))), id === 'us' ? STATE_COUNTS : COUNTS)
}
const read = (k: string): string[] | null => { try { const v = JSON.parse(localStorage.getItem(k) ?? 'null'); return Array.isArray(v) ? v : null } catch { return null } }
const write = (k: string, v: string[]) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage full */ } }

// Whatever you had before celebrations existed doesn't set them off now.
const start = (id: AtlasId) => read(KEYS[id]) ?? (() => { const v = now(id); write(KEYS[id], v); return v })()
const had: Record<AtlasId, string[]> = { geography: start('geography'), us: start('us') }

/** Anything newly reached. Each one is celebrated once, ever. */
export function newWins(id: AtlasId): string[] {
  const fresh = now(id).filter((w) => !had[id].includes(w))
  if (fresh.length) { had[id] = [...had[id], ...fresh]; write(KEYS[id], had[id]) }
  return worthShowing(fresh)
}

export function levels(): Record<1 | 2 | 3, number> {
  const out = { 1: 0, 2: 0, 3: 0 }, t = Date.now()
  for (const id of QUIZ_IDS) { const l: Level = placeLevel(progress.data, 'geography', WORLD_MODES, id, t); if (l) out[l]++ }
  return out
}

/** Right answers in a row, carried from round to round until a miss. */
export const run = $state({ now: 0, best: (() => { try { return Number(localStorage.getItem(RUN_KEY)) || 0 } catch { return 0 } })() })
export function keepRun(ok: boolean) {
  run.now = ok ? run.now + 1 : 0
  if (run.now > run.best) { run.best = run.now; try { localStorage.setItem(RUN_KEY, String(run.best)) } catch { /* storage full */ } }
}
