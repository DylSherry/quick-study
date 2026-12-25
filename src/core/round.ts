import { isDue, itemState, urgency } from './knowledge'
import type { ProgressMap } from './progressStore'
import type { Item } from './questions'

/** retry: which repeat this is. first: where the question was first asked. */
export type Ask = { item: Item; modeId: string; retry?: number; first?: number }
type Opts = { items: Item[]; topic: string; modes: string[]; progress: ProgressMap; now: number; n: number; rng: () => number }

/** Typing a name is harder than spotting it, so mixed rounds only ask for it once the easy version is known. */
const NEEDS: Record<string, string> = { type: 'flags' }

/** At most this many revision questions in a round, so there is always something new. */
const MAX_OLD = { round: 6, today: 7 }

const mixer = (rng: () => number) => <T>(a: T[]) => a.map((v) => [rng(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])

function sort({ items, topic, modes, progress, now, rng }: Opts) {
  const mix = mixer(rng), at = (id: string, m: string) => progress[`${topic}/${m}/${id}`]
  const old: (Ask & { u: number })[] = [], fresh: Ask[] = [], rest: Ask[] = []
  for (const item of mix(items)) {
    const ready = (m: string) => !NEEDS[m] || !modes.includes(NEEDS[m]) || itemState(at(item.id, m), now) !== 'new' || ['known', 'fading'].includes(itemState(at(item.id, NEEDS[m]), now))
    const ms = mix(modes).filter(ready)
    const due = ms.filter((m) => isDue(at(item.id, m), now)).sort((a, b) => urgency(at(item.id, b), now) - urgency(at(item.id, a), now))[0]
    const unseen = ms.find((m) => itemState(at(item.id, m), now) === 'new')
    if (due) old.push({ item, modeId: due, u: urgency(at(item.id, due), now) })
    else if (unseen) fresh.push({ item, modeId: unseen })
    else rest.push({ item, modeId: ms[0] })
  }
  return { mix, old, fresh, rest }
}
const fill = (n: number, max: number, old: Ask[], fresh: Ask[], rest: Ask[]): Ask[] => {
  const first = old.slice(0, Math.max(max, n - fresh.length))
  return [...first, ...fresh, ...rest].slice(0, n).map(({ item, modeId }) => ({ item, modeId }))
}

/** A round the player picked: one region, one mode or a mix. */
export function buildRound(o: Opts): Ask[] {
  const { mix, old, fresh, rest } = sort(o)
  return mix(fill(o.n, MAX_OLD.round, old, fresh, rest))
}

/** Today's ten: what is closest to being forgotten, plus a few new ones from one region. */
export function todayRound(o: Opts & { region: string }): Ask[] {
  const { mix, old, fresh, rest } = sort(o)
  old.sort((a, b) => b.u - a.u)
  // Meet a country in one mode before adding the others, and stay in one part of the world.
  const met = (a: Ask) => o.modes.some((m) => o.progress[`${o.topic}/${m}/${a.item.id}`])
  const rank = (a: Ask) => (met(a) ? 2 : 0) + (a.item.group === o.region ? 0 : 1)
  fresh.sort((a, b) => rank(a) - rank(b))
  // Each day, move one country on from spotting to typing.
  const step = fresh.findIndex((a) => NEEDS[a.modeId])
  if (step > 0) fresh.unshift(...fresh.splice(step, 1))
  return mix(fill(o.n, MAX_OLD.today, old, fresh, rest))
}

/** Put a missed question back in a few turns later, twice at most. */
export function requeue(asks: Ask[], at: number): Ask[] {
  const a = asks[at], retry = (a.retry ?? 0) + 1
  if (retry > 2) return asks
  const out = asks.slice()
  out.splice(Math.min(at + 4, asks.length), 0, { item: a.item, modeId: a.modeId, retry, first: a.first ?? at })
  return out
}
