// Spaced repetition, kept small. A country counts from its first right answer, moves up by
// being right again on another day, and each well-timed review makes the next gap longer. Pure TS, no UI imports.
import { dayKey } from './days'

export type ItemProgress = {
  /** Separate days answered right, minus slips. 0 = not learned, 1 = just learned, 2+ = remembered. */
  days: number
  /** Days a known item stays fresh before it starts to fade. */
  gap: number
  last: number
  lastRight: number
  seen: number
  right: number
}

export const NEW_ITEM: ItemProgress = { days: 0, gap: 1, last: 0, lastRight: 0, seen: 0, right: 0 }

const HOUR = 3_600_000, DAY = 24 * HOUR
export const FIRST_GAP = 3
export const MAX_GAP = 180
/** A review at the right moment makes the gap this many times longer. */
const GROWTH = 2.3

/** Far enough from the last right answer to prove memory: another day, and not just past midnight. */
export const isNewDay = (p: ItemProgress, now: number) => dayKey(new Date(now)) !== dayKey(new Date(p.lastRight)) && now - p.lastRight >= 4 * HOUR

export function recordAnswer(p: ItemProgress, correct: boolean, now: number): ItemProgress {
  const seen = p.seen + 1
  if (!correct) {
    // One slip costs a step, not everything. lastRight moves so a same-day fix can't undo it.
    const days = Math.max(0, Math.min(p.days, 2) - 1)
    return { ...p, seen, days, gap: days ? Math.max(FIRST_GAP, p.gap * 0.4) : 1, last: now, lastRight: now }
  }
  const next = { ...p, seen, right: p.right + 1, last: now }
  if (p.days === 0) return { ...next, days: 1, gap: 1, lastRight: now }
  if (!isNewDay(p, now)) return next
  // Reviewing early proves less, so it stretches the gap less.
  const timing = Math.min(1, (now - p.lastRight) / DAY / p.gap)
  const gap = p.days === 1 ? Math.max(FIRST_GAP, p.gap) : Math.min(MAX_GAP, p.gap * (1 + (GROWTH - 1) * timing))
  return { ...next, days: p.days + 1, gap, lastRight: now }
}
