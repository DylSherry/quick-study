import { dayKey } from './days'

/** What happened each day: right answers, and how many places or elements were new. */
export type Log = Record<string, { right: number; fresh: number }>
export type Sum = { days: number; right: number; fresh: number }
const KEEP = 120

export function addTo(log: Log, day: string, ok: boolean, fresh: boolean): Log {
  const d = log[day] ?? { right: 0, fresh: 0 }, out = { ...log, [day]: { right: d.right + (ok ? 1 : 0), fresh: d.fresh + (fresh ? 1 : 0) } }
  const old = Object.keys(out).sort().slice(0, -KEEP)
  for (const k of old) delete out[k]
  return out
}
/** Monday of the week `back` weeks ago. */
export const monday = (now: Date, back = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - back * 7)
export function weekSum(log: Log, now: Date, back = 0): Sum {
  const m = monday(now, back), s = { days: 0, right: 0, fresh: 0 }
  for (let i = 0; i < 7; i++) { const d = log[dayKey(new Date(m.getFullYear(), m.getMonth(), m.getDate() + i))]; if (d) { s.days++; s.right += d.right; s.fresh += d.fresh } }
  return s
}
export function cleanLog(v: unknown): Log {
  const out: Log = {}
  if (v && typeof v === 'object') for (const [k, d] of Object.entries(v)) if (/^\d{4}-\d\d-\d\d$/.test(k) && Number.isInteger(d?.right) && Number.isInteger(d?.fresh)) out[k] = { right: d.right, fresh: d.fresh }
  return out
}
/** The fuller record of each day wins. */
export function mergeLog(a: Log, b: Log): Log {
  const out = { ...a }
  for (const [k, d] of Object.entries(b)) if (!out[k] || d.right > out[k].right) out[k] = d
  return out
}
