import { plain } from './typing'

export type Findable = { id: string; name: string; capital?: string; symbol?: string; altNames?: string[] }

/** Lower is better. 0: symbol or whole name. 1: name starts with it. 2: a later word does. 3: another name for it. 4: its capital. */
function rank(p: Findable, q: string): number {
  const starts = (s: string) => ` ${plain(s)}`.includes(` ${q}`), name = plain(p.name)
  if (name === q || (p.symbol && p.symbol.toLowerCase() === q)) return 0
  if (name.startsWith(q)) return 1
  if (starts(p.name)) return 2
  if (p.altNames?.some(starts)) return 3
  return p.capital && starts(p.capital) ? 4 : 9
}

/** Places that match, best first. */
export function search<T extends Findable>(all: T[], typed: string, most = 20): T[] {
  const q = plain(typed)
  if (!q) return []
  return all.map((p) => ({ p, r: rank(p, q) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r || a.p.name.localeCompare(b.p.name)).slice(0, most).map((x) => x.p)
}
