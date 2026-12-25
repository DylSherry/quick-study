// Checks typed country names: forgiving about accents, "the", "St" and small slips,
// strict about anything closer to another country.
import { TWINS } from './lookalikes'

export type Named = { id: string; name: string; altNames?: string[] }
export type Verdict = { kind: 'right' | 'typo' | 'unknown' } | { kind: 'other' | 'twin'; other: Named }

export const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’ʻ.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/^the /, '').replace(/^st /, 'saint ')

const names = (c: Named) => [c.name, ...(c.altNames ?? [])].map(plain)

export const exact = (typed: string, c: Named) => { const t = plain(typed); return t !== '' && names(c).includes(t) }

/** Edits between two words, counting swapped neighbours as one. */
function edits(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
  }
  return d[a.length][b.length]
}
/** Short names leave no room for slips: Iran and Iraq are one letter apart. */
const slack = (n: string) => (n.length < 5 ? 0 : n.length < 9 ? 1 : 2)

export function judge(typed: string, target: Named, all: Named[]): Verdict {
  if (exact(typed, target)) return { kind: 'right' }
  const t = plain(typed)
  let best: Named | null = all.find((c) => c.id !== target.id && exact(typed, c)) ?? null
  if (!best) {
    let top = Infinity
    // The target goes last, so a tie with another country counts as the other one.
    for (const c of [...all.filter((x) => x.id !== target.id), target]) for (const n of names(c)) {
      const e = edits(t, n)
      if (e <= slack(n) && e < top) { top = e; best = c }
    }
  }
  if (!best) return { kind: 'unknown' }
  if (best.id === target.id) return { kind: 'typo' }
  return { kind: TWINS.some((p) => p.includes(best!.id) && p.includes(target.id)) ? 'twin' : 'other', other: best }
}
