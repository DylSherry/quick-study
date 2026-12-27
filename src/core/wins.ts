/** Things worth a celebration: a finished continent, a round number of countries, the whole world. */
export const COUNTS = [25, 50, 100, 150]
export const STATE_COUNTS = [10, 25, 40]
export const ELEMENT_COUNTS = [10, 25, 50, 75, 100]
export function winsOf(places: { id: string; group: string }[], have: Set<string>, counts = COUNTS): string[] {
  const groups = [...new Set(places.map((p) => p.group))]
  return [
    ...groups.filter((g) => places.every((p) => p.group !== g || have.has(p.id))),
    ...counts.filter((n) => have.size >= n).map(String),
    ...(places.length && have.size === places.length ? ['World'] : []),
  ]
}
/** When several arrive together, skip the ones a bigger one already covers. */
export function worthShowing(fresh: string[]): string[] {
  if (fresh.includes('World')) return ['World']
  const top = Math.max(0, ...fresh.map(Number).filter(Number.isFinite))
  return fresh.filter((w) => !Number.isFinite(Number(w)) || Number(w) === top)
}
