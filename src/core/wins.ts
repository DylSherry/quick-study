/** Things worth a celebration: a finished continent, a round number of countries, the whole world. */
export const COUNTS = [25, 50, 100, 150]
export function winsOf(places: { id: string; group: string }[], have: Set<string>): string[] {
  const groups = [...new Set(places.map((p) => p.group))]
  return [
    ...groups.filter((g) => places.every((p) => p.group !== g || have.has(p.id))),
    ...COUNTS.filter((n) => have.size >= n).map(String),
    ...(places.length && have.size === places.length ? ['World'] : []),
  ]
}
/** When several arrive together, skip the ones a bigger one already covers. */
export function worthShowing(fresh: string[]): string[] {
  if (fresh.includes('World')) return ['World']
  const top = Math.max(0, ...fresh.map(Number).filter(Number.isFinite))
  return fresh.filter((w) => !Number.isFinite(Number(w)) || Number(w) === top)
}
