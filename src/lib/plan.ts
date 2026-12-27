import { todayRound } from '../core/round'
import type { Item } from '../core/questions'
import { progress } from './progress.svelte'
import { ATLASES, nextRegion, type AtlasId } from './stage.svelte'

/** What the next ten will hold, in a few words. */
export function todayPlan(id: AtlasId): string {
  const { topic, places, modes, unit } = ATLASES[id], region = nextRegion(id)
  const r = todayRound({ items: places.filter((p) => p.id) as unknown as Item[], topic, modes, progress: progress.data, now: Date.now(), n: 10, rng: () => 0.5, region })
  const old = r.filter((a) => modes.some((m) => progress.data[`${topic}/${m}/${a.item.id}`])).length
  return old === 0 ? id === 'elements' ? 'New elements' : `New ${unit} in ${id === 'us' ? 'the ' : ''}${region}` : old === r.length ? `${old} to revise` : `${old} to revise, ${r.length - old} new`
}
