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
