const pad = (n: number) => String(n).padStart(2, '0')
/** Local calendar day, e.g. "2026-12-25". */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export type Day = { name: string; played: boolean; today: boolean }
/** This week, Monday to Sunday. */
export function weekOf(played: string[], now: Date): Day[] {
  const set = new Set(played), back = (now.getDay() + 6) % 7
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + i)
    return { name, played: set.has(dayKey(d)), today: i === back }
  })
}
