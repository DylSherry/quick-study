import type { ItemProgress } from './mastery'

export type ProgressKey = string // "topic/mode/itemId"
export type ProgressMap = Record<ProgressKey, ItemProgress>

export interface Storage {
  getItem(k: string): string | null
  setItem(k: string, v: string): void
}

export const STORAGE_KEY = 'study.progress.v1'
const VERSION = 1
const FIELDS = ['strength', 'stabilityDays', 'lastSeen', 'seen', 'correct'] as const

function isProgress(v: unknown): v is ItemProgress {
  if (!v || typeof v !== 'object') return false
  return FIELDS.every((f) => Number.isFinite((v as Record<string, unknown>)[f]))
}

export function loadProgress(s: Storage): ProgressMap {
  try {
    const raw = s.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || parsed.version !== VERSION) return {}
    const data = parsed.data
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
    const out: ProgressMap = {}
    for (const [k, v] of Object.entries(data)) {
      if (isProgress(v)) out[k] = { strength: v.strength, stabilityDays: v.stabilityDays, lastSeen: v.lastSeen, seen: v.seen, correct: v.correct }
    }
    return out
  } catch {
    return {}
  }
}

export function saveProgress(s: Storage, data: ProgressMap): void {
  try {
    s.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, data }))
  } catch {
    // Storage full or unavailable: progress for this session stays in memory.
  }
}
