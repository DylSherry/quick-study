const between = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00Z`) - Date.parse(`${a}T12:00Z`)) / 864e5)

type State = { learned: number; played: string[]; saved: string; later: string; today: string }
/** Only when there's something worth losing, at most every two weeks, and a week's peace after "not now". Days are "2026-12-26". */
export function shouldRemind({ learned, played, saved, later, today }: State): boolean {
  if (learned < 15 || played.length < 2) return false
  if (later && between(later, today) < 7) return false
  return !saved || (between(saved, today) >= 14 && played.some((d) => d > saved))
}

export function ago(saved: string, today: string): string {
  if (!saved) return 'Only on this phone so far'
  const n = between(saved, today)
  return `Last saved ${n < 1 ? 'today' : n === 1 ? 'yesterday' : n < 14 ? `${n} days ago` : `${Math.floor(n / 7)} weeks ago`}`
}
