import type { ItemProgress } from './mastery'
import type { ProgressMap } from './progressStore'

/** new: never answered. known: fresh. fading: still yours, needs a refresh. lost: gone, or last answered wrong. */
export type State = 'new' | 'known' | 'fading' | 'lost'

/** How much is remembered (1 = just seen) when a known item starts to fade, and when it is lost. */
export const FADE_AT = 0.6
export const LOST_AT = 0.1
const DAY = 86_400_000

export function itemState(p: ItemProgress | undefined, now: number): State {
  if (!p || p.seen === 0) return 'new'
  if (p.strength < 0.5) return 'lost'
  const kept = Math.exp(-Math.max(0, now - p.lastSeen) / DAY / Math.max(p.stabilityDays, 0.01))
  return kept >= FADE_AT ? 'known' : kept >= LOST_AT ? 'fading' : 'lost'
}

const RANK: Record<State, number> = { new: 0, lost: 1, fading: 2, known: 3 }

export function placeState(progress: ProgressMap, topic: string, modes: string[], id: string, now: number): State {
  let best: State = 'new'
  for (const m of modes) {
    const s = itemState(progress[`${topic}/${m}/${id}`], now)
    if (RANK[s] > RANK[best]) best = s
  }
  return best
}

export function tally(progress: ProgressMap, topic: string, modes: string[], ids: string[], now: number): { have: number; fading: string[] } {
  let have = 0
  const fading: string[] = []
  for (const id of ids) {
    const s = placeState(progress, topic, modes, id, now)
    if (s === 'known' || s === 'fading') have++
    if (s === 'fading') fading.push(id)
  }
  return { have, fading }
}
