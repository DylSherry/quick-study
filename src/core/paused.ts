// A round or lesson left halfway, so it can be picked up again. One at a time: the latest.
import type { Ask } from './round'
import type { Item } from './questions'
import type { Step } from './lessons'

type Slim = [id: string, modeId: string, kind: 0 | 1 | 2, first: number]
export type PausedRound = { kind: 'round'; topic: string; mode: string; group: string | null; asks: Slim[]; at: number; done: number; total: number; label: string; tally: unknown; when: number }
export type PausedLesson = { kind: 'lesson'; topic: string; n: number; steps: Step[]; at: number; filled: string[]; label: string; when: number }
export type Paused = PausedRound | PausedLesson
export const KEEP = 24 * 3600_000

export const pack = (asks: Ask[]): Slim[] => asks.map((a) => [a.item.id, a.modeId, a.meet ? 1 : a.retry ? 2 : 0, a.first ?? -1])
/** Null if a question no longer exists, after an update say. */
export function unpack(s: Slim[], items: Item[], modes: string[]): Ask[] | null {
  const by = new Map(items.map((i) => [i.id, i])), out: Ask[] = []
  for (const [id, modeId, kind, first] of s) {
    const item = by.get(id)
    if (!item || !modes.includes(modeId)) return null
    out.push({ item, modeId, ...(kind === 1 && { meet: true }), ...(kind === 2 && { retry: true, first }) })
  }
  return out
}
export function parse(raw: string | null, now: number): Paused | null {
  try {
    const p = JSON.parse(raw ?? 'null')
    const ok = p && typeof p.topic === 'string' && typeof p.at === 'number' && now - p.when < KEEP && now >= p.when - 60_000 && (p.kind === 'round' ? Array.isArray(p.asks) && p.at < p.asks.length : p.kind === 'lesson' && Array.isArray(p.steps) && p.at < p.steps.length)
    return ok ? p : null
  } catch { return null }
}
