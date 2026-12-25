/** Deals items in random order, all of them before any repeat, never the same one twice running. */
export function dealer<T>(items: T[], rng: () => number): () => T {
  let deck: T[] = [], last: T | undefined
  return () => {
    if (!deck.length) {
      deck = items.map((v) => [rng(), v] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
      if (deck.length > 1 && deck[deck.length - 1] === last) deck.unshift(deck.pop()!)
    }
    return (last = deck.pop()!)
  }
}
export const isBest = (score: number, best: number) => score > 0 && score > best

/** Best scores by "kind/region". */
export type Bests = Record<string, number>
export const cleanBests = (v: unknown): Bests => (v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isInteger(n) && n > 0)) : {})
export const mergeBests = (a: Bests, b: Bests): Bests => {
  const out = { ...a }
  for (const [k, n] of Object.entries(b)) out[k] = Math.max(n, out[k] ?? 0)
  return out
}
