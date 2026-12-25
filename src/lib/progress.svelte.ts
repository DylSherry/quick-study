import { dayKey } from '../core/days'
import { loadProgress, saveProgress, type ProgressMap } from '../core/progressStore'
import { recordAnswer, NEW_ITEM } from '../core/mastery'

export const progress: { data: ProgressMap } = $state({ data: loadProgress(localStorage) })

export const keyFor = (topic: string, modeId: string) => (itemId: string) => `${topic}/${modeId}/${itemId}`

const DAYS_KEY = 'study.days.v1'
function loadDays(): string[] {
  let saved: unknown = []
  try { saved = JSON.parse(localStorage.getItem(DAYS_KEY) ?? '[]') } catch { /* start fresh */ }
  // Older versions didn't log days, so fill in what the answers themselves show.
  const seen = Object.values(progress.data).filter((p) => p.lastSeen > 0).map((p) => dayKey(new Date(p.lastSeen)))
  return [...new Set([...(Array.isArray(saved) ? saved.filter((d) => typeof d === 'string') : []), ...seen])].sort().slice(-400)
}
export const days: { list: string[] } = $state({ list: loadDays() })

export function answer(key: string, correct: boolean) {
  progress.data[key] = recordAnswer(progress.data[key] ?? NEW_ITEM, correct, Date.now())
  saveProgress(localStorage, $state.snapshot(progress.data))
  const today = dayKey(new Date())
  if (!days.list.includes(today)) {
    days.list.push(today)
    try { localStorage.setItem(DAYS_KEY, JSON.stringify(days.list)) } catch { /* storage full */ }
  }
}
