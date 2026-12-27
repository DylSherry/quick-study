import { isNewDay, type ItemProgress } from './mastery'
import type { ProgressMap } from './progressStore'

/**
 * new: never answered. lost: missed, or forgotten. learning: right on one day so far.
 * known: right on two or more days. fading: due a refresh.
 * All but new and lost count as yours.
 */
export type State = 'new' | 'lost' | 'learning' | 'fading' | 'known'

const DAY = 86_400_000
/** How long before an unrevised item is lost, in gaps (known) or days (just started). */
const LOST_GAPS = 4.5
const LOST_START = 10
/** Days a first right answer stays bright. */
const FADE_START = 3

export const isYours = (s: State) => s !== 'new' && s !== 'lost'

const age = (p: ItemProgress, now: number) => Math.max(0, now - p.last) / DAY
const lostAfter = (p: ItemProgress) => (p.days === 1 ? LOST_START : p.gap * LOST_GAPS)

export function itemState(p: ItemProgress | undefined, now: number): State {
  if (!p || p.seen === 0) return 'new'
  if (p.days === 0 || age(p, now) > lostAfter(p)) return 'lost'
  if (p.days === 1) return age(p, now) >= FADE_START ? 'fading' : 'learning'
  return age(p, now) >= p.gap ? 'fading' : 'known'
}

/** Would answering this now do any good? */
export function isDue(p: ItemProgress | undefined, now: number): boolean {
  const s = itemState(p, now)
  return s === 'fading' || s === 'lost' || (s === 'learning' && isNewDay(p!, now))
}

/** Something you keep getting wrong: missed at least twice, and not yet right on two separate days. */
export const isTricky = (p: ItemProgress | undefined) => !!p && p.seen - p.right >= 2 && p.days < 2
/** Worth asking now. One you've just got right waits until tomorrow, when it can prove it stuck. */
export const trickyNow = (p: ItemProgress | undefined, now: number) => isTricky(p) && (p!.days === 0 || isNewDay(p!, now))
export const trickyCount = (progress: ProgressMap, topic: string, modes: string[], ids: string[], now: number) =>
  ids.reduce((n, id) => n + modes.filter((m) => trickyNow(progress[`${topic}/${m}/${id}`], now)).length, 0)

/** 0..1+: how close a learned item is to being lost. */
export const urgency = (p: ItemProgress, now: number) => (p.days === 0 ? 0.5 : age(p, now) / lostAfter(p))

const RANK: Record<State, number> = { new: 0, lost: 1, fading: 2, learning: 3, known: 4 }

export function placeState(progress: ProgressMap, topic: string, modes: string[], id: string, now: number): State {
  let best: State = 'new'
  for (const m of modes) {
    const s = itemState(progress[`${topic}/${m}/${id}`], now)
    if (RANK[s] > RANK[best]) best = s
  }
  return best
}

export type Tally = { have: number; fading: string[] }
export function tally(progress: ProgressMap, topic: string, modes: string[], ids: string[], now: number): Tally {
  const t: Tally = { have: 0, fading: [] }
  for (const id of ids) {
    const s = placeState(progress, topic, modes, id, now)
    if (isYours(s)) t.have++
    if (s === 'fading') t.fading.push(id)
  }
  return t
}

/** For one skill. 0 none, 1 bronze (got it right), 2 silver (still knew it another day), 3 gold (holds for three weeks or more). */
export type Level = 0 | 1 | 2 | 3
export const LEVEL_NAMES = ['', 'Bronze', 'Silver', 'Gold']
export function levelOf(p: ItemProgress | undefined, now: number): Level {
  if (!isYours(itemState(p, now))) return 0
  return p!.days < 2 ? 1 : p!.gap >= 21 ? 3 : 2
}
/** Typing a name is a harder way to show you know the flag, not a separate thing to know. */
export const skillsOf = (modes: string[]) => modes.filter((m) => m !== 'type')
/** Nice to know, but not needed for gold. */
const EXTRA = ['outlines']
export const goldSkills = (modes: string[]) => skillsOf(modes).filter((m) => !EXTRA.includes(m))
/** Bronze and silver come from any one skill. Gold means the main ones (flag, capital and place; symbol and place) are all silver. */
export function placeLevel(progress: ProgressMap, topic: string, modes: string[], id: string, now: number): Level {
  const level = (m: string) => levelOf(progress[`${topic}/${m}/${id}`], now), all = skillsOf(modes).map(level)
  if (all.length === 1) return all[0]
  return goldSkills(modes).every((m) => level(m) >= 2) ? 3 : (Math.min(2, Math.max(...all)) as Level)
}
