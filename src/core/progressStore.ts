import { FIRST_GAP, type ItemProgress } from './mastery'

export type ProgressMap = Record<string, ItemProgress> // "topic/mode/itemId"
export interface Storage { getItem(k: string): string | null; setItem(k: string, v: string): void }

export const STORAGE_KEY = 'study.progress.v2'
export const OLD_KEY = 'study.progress.v1'
const FIELDS = ['days', 'gap', 'last', 'lastRight', 'seen', 'right'] as const
const OLD_FIELDS = ['strength', 'stabilityDays', 'lastSeen', 'seen', 'correct'] as const

const has = (v: unknown, fields: readonly string[]): v is Record<string, number> => !!v && typeof v === 'object' && fields.every((f) => Number.isFinite((v as any)[f]))

/** Keep only complete, sensible records. */
export function clean(data: unknown): ProgressMap {
  const out: ProgressMap = {}
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out
  for (const [k, v] of Object.entries(data)) if (has(v, FIELDS) && v.gap > 0) out[k] = Object.fromEntries(FIELDS.map((f) => [f, v[f]])) as ItemProgress
  return out
}

/** The first version didn't record which days answers came on, so two right answers get the benefit of the doubt. */
export function upgrade(data: unknown): ProgressMap {
  const out: ProgressMap = {}
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out
  for (const [k, v] of Object.entries(data)) {
    if (!has(v, OLD_FIELDS)) continue
    const days = v.strength < 0.5 ? 0 : Math.min(2, v.correct)
    out[k] = { days, gap: days === 2 ? FIRST_GAP : 1, last: v.lastSeen, lastRight: v.lastSeen, seen: v.seen, right: v.correct }
  }
  return out
}

function read(s: Storage, key: string, version: number): unknown {
  try {
    const p = JSON.parse(s.getItem(key) ?? 'null')
    return p?.version === version ? p.data : null
  } catch { return null }
}

export function loadProgress(s: Storage): ProgressMap {
  const now = read(s, STORAGE_KEY, 2)
  return now ? clean(now) : upgrade(read(s, OLD_KEY, 1))
}

export function saveProgress(s: Storage, data: ProgressMap): void {
  try { s.setItem(STORAGE_KEY, JSON.stringify({ version: 2, data })) } catch { /* full or blocked: this session stays in memory */ }
}

export function mergeProgress(a: ProgressMap, b: ProgressMap): ProgressMap {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) if (!out[k] || v.last > out[k].last) out[k] = v
  return out
}
