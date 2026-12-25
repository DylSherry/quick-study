import { placeState, placeLevel, type Level } from '../core/knowledge'
import { winsOf } from '../core/wins'
import { places, QUIZ_IDS, WORLD_MODES } from './stage.svelte'
import { progress } from './progress.svelte'

const KEY = 'study.wins.v1', RUN_KEY = 'study.run.v1'
const quiz = places.filter((p) => p.id).map((p) => ({ id: p.id!, group: p.group! }))
const now = () => winsOf(quiz, new Set(QUIZ_IDS.filter((id) => ['known', 'fading'].includes(placeState(progress.data, 'geography', WORLD_MODES, id, Date.now())))))
const read = (): string[] | null => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return Array.isArray(v) ? v : null } catch { return null } }
const write = (v: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* storage full */ } }

// Whatever you had before celebrations existed doesn't set them off now.
let had = read() ?? (() => { const v = now(); write(v); return v })()

/** Anything newly reached. Each one is celebrated once, ever. */
export function newWins(): string[] {
  const fresh = now().filter((w) => !had.includes(w))
  if (fresh.length) { had = [...had, ...fresh]; write(had) }
  // Reaching the whole world says it all.
  return fresh.includes('World') ? ['World'] : fresh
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
