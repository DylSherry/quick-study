import { isDue, isYours, itemState, placeState, trickyNow, urgency } from './knowledge'
import type { ProgressMap } from './progressStore'
import type { Item } from './questions'
import { fame } from './fame'
import shapeless from './shapeless.json'

/** retry: a second try at a missed one. first: where the question was first asked. meet: a card to read, not a question. */
export type Ask = { item: Item; modeId: string; retry?: boolean; first?: number; meet?: boolean }
type Opts = { items: Item[]; topic: string; modes: string[]; progress: ProgressMap; now: number; n: number; rng: () => number }

/** Harder ways to be asked. Mixed rounds hold them back until the easier one has been right on this many days. */
const FIRST: Record<string, [easier: string, days: number][]> = { type: [['flags', 2], ['symbols', 2]], find: [['symbols', 1], ['flags', 1]], capitals: [['flags', 1]], outlines: [['find', 1]] }
const before = (m: string, modes: string[]) => FIRST[m]?.find(([e]) => modes.includes(e))
const NO_SHAPE = new Set(shapeless)
/** Some places have no outline worth showing. */
export const canAsk = (id: string, mode: string) => mode !== 'outlines' || !NO_SHAPE.has(id)

/** At most this many revision questions in a round, so there is always something new. */
const MAX_OLD = { round: 6, today: 7 }

const mixer = (rng: () => number) => <T>(a: T[]) => a.map((v) => [rng(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])

function sort({ items, topic, modes, progress, now, rng }: Opts) {
  const mix = mixer(rng), at = (id: string, m: string) => progress[`${topic}/${m}/${id}`]
  const old: (Ask & { u: number })[] = [], fresh: Ask[] = [], rest: Ask[] = []
  for (const item of mix(items)) {
    const ready = (m: string) => {
      const b = before(m, modes)
      return !b || itemState(at(item.id, m), now) !== 'new' || (at(item.id, b[0])?.days >= b[1] && isYours(itemState(at(item.id, b[0]), now)))
    }
    const ms = mix(modes).filter((m) => canAsk(item.id, m) && ready(m))
    if (!ms.length) continue
    const due = ms.filter((m) => isDue(at(item.id, m), now)).sort((a, b) => urgency(at(item.id, b), now) - urgency(at(item.id, a), now))[0]
    const unseen = ms.find((m) => itemState(at(item.id, m), now) === 'new')
    if (due) old.push({ item, modeId: due, u: urgency(at(item.id, due), now) })
    else if (unseen) fresh.push({ item, modeId: unseen })
    else rest.push({ item, modeId: ms[0] })
  }
  // Well-known ones first.
  fresh.sort((a, b) => tier(a) - tier(b))
  return { mix, old, fresh, rest }
}
const tier = (a: Ask) => Number(a.item.tier ?? fame(a.item.id))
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
  // Half new faces from one part of the world, half a harder question about ones already met: that way both keep growing.
  const met = (a: Ask) => o.modes.some((m) => o.progress[`${o.topic}/${m}/${a.item.id}`]), away = (a: Ask) => Number(a.item.group !== o.region)
  const faces = fresh.filter((a) => !met(a)).sort((a, b) => away(a) - away(b) || tier(a) - tier(b)), harder = fresh.filter(met)
  fresh.length = 0
  while (faces.length || harder.length) { if (faces.length) fresh.push(faces.shift()!); if (harder.length) fresh.push(harder.shift()!) }
  return mix(fill(o.n, MAX_OLD.today, old, fresh, rest))
}

/** Only what is fading, closest to being lost first. */
export function refreshRound(o: Opts): Ask[] {
  const at = (id: string, m: string) => o.progress[`${o.topic}/${m}/${id}`]
  const out = o.items.filter((i) => placeState(o.progress, o.topic, o.modes, i.id, o.now) === 'fading').map((item) => {
    const ms = o.modes.filter((m) => itemState(at(item.id, m), o.now) === 'fading'), easy = ms.filter((m) => m !== 'type')
    const u = (m: string) => urgency(at(item.id, m), o.now)
    const modeId = (easy.length ? easy : ms).sort((a, b) => u(a) - u(b))[0]
    return { item, modeId, u: u(modeId) }
  })
  return out.sort((a, b) => b.u - a.u).slice(0, o.n).map(({ item, modeId }) => ({ item, modeId }))
}

/** Only what you keep getting wrong, most missed first. */
export function trickyRound(o: Opts): Ask[] {
  const at = (id: string, m: string) => o.progress[`${o.topic}/${m}/${id}`], mix = mixer(o.rng)
  const all = o.items.flatMap((item) => o.modes.filter((m) => canAsk(item.id, m) && trickyNow(at(item.id, m), o.now)).map((modeId) => ({ item, modeId, missed: at(item.id, modeId).seen - at(item.id, modeId).right })))
  return mix(mix(all).sort((a, b) => b.missed - a.missed).slice(0, o.n)).map(({ item, modeId }) => ({ item, modeId }))
}

/**
 * Introduce new countries before asking about them: meet up to three, then answer those mixed with
 * older ones, then meet the next few. The gap between seeing and recalling is what makes it stick.
 */
export function weave(asks: Ask[], isNew: (a: Ask) => boolean, rng: () => number): Ask[] {
  const fresh = asks.filter(isNew), old = asks.filter((a) => !isNew(a))
  if (!fresh.length) return asks
  const mix = mixer(rng), groups = Math.max(1, Math.floor((fresh.length + 1) / 3)), out: Ask[] = []
  for (let g = 0; g < groups; g++) {
    const part = <T>(a: T[]) => a.slice(Math.round((a.length * g) / groups), Math.round((a.length * (g + 1)) / groups))
    const meet = part(fresh), ask = mix([...meet, ...part(old)]), last = meet[meet.length - 1]
    if (ask.length > 1 && ask[0] === last) ask.push(ask.shift()!)
    out.push(...meet.map((a) => ({ ...a, meet: true })), ...ask)
  }
  return out
}

/** A missed question gets one more try, after everything else. */
export function requeue(asks: Ask[], at: number): Ask[] {
  const a = asks[at]
  return a.retry ? asks : [...asks, { item: a.item, modeId: a.modeId, retry: true, first: at }]
}
