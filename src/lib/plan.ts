import { todayRound } from '../core/round'
import type { Item } from '../core/questions'
import { progress } from './progress.svelte'
import { places, nextRegion, WORLD_MODES } from './stage.svelte'

/** What the next ten will hold, in a few words. */
export function todayPlan(): string {
  const region = nextRegion()
  const r = todayRound({ items: places.filter((p) => p.id) as unknown as Item[], topic: 'geography', modes: WORLD_MODES, progress: progress.data, now: Date.now(), n: 10, rng: () => 0.5, region })
  const old = r.filter((a) => WORLD_MODES.some((m) => progress.data[`geography/${m}/${a.item.id}`])).length
  return old === 0 ? `New countries in ${region}` : old === r.length ? `${old} to revise` : `${old} to revise, ${r.length - old} new`
}
