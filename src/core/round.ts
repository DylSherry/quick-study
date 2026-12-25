import { itemState, placeState } from './knowledge'
import type { ProgressMap } from './progressStore'
import type { Item } from './questions'

export type Ask = { item: Item; modeId: string }
type Opts = { items: Item[]; topic: string; modes: string[]; progress: ProgressMap; now: number; n: number; rng: () => number; refresh?: boolean }

/** At most this many revision questions in a normal round, so there is always something new. */
const MAX_OLD = 6

export function buildRound({ items, topic, modes, progress, now, n, rng, refresh }: Opts): Ask[] {
  const state = (id: string, m: string) => itemState(progress[`${topic}/${m}/${id}`], now)
  const mix = <T>(a: T[]) => a.map((v) => [rng(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])
  if (refresh) {
    return mix(items.filter((i) => placeState(progress, topic, modes, i.id, now) === 'fading'))
      .slice(0, n)
      .map((item) => ({ item, modeId: mix(modes.filter((m) => state(item.id, m) === 'fading'))[0] }))
  }
  const old: Ask[] = [], fresh: Ask[] = [], known: Ask[] = []
  for (const item of mix(items)) {
    const ms = mix(modes)
    const due = ms.find((m) => ['fading', 'lost'].includes(state(item.id, m)))
    const unseen = ms.find((m) => state(item.id, m) === 'new')
    if (due) old.push({ item, modeId: due })
    else if (unseen) fresh.push({ item, modeId: unseen })
    else known.push({ item, modeId: ms[0] })
  }
  const first = old.slice(0, Math.max(MAX_OLD, n - fresh.length))
  const pick = [...first, ...fresh.slice(0, Math.max(0, n - first.length))]
  return mix([...pick, ...known].slice(0, n))
}
