import { combine, pack, unpack } from '../core/backup'
import { loadBests, saveBests } from './sprintBests'
import type { MapId } from './router.svelte'
import { dayKey } from '../core/days'
import { loadProgress, saveProgress, type ProgressMap } from '../core/progressStore'
import { recordAnswer, NEW_ITEM } from '../core/mastery'

export const progress: { data: ProgressMap } = $state({ data: loadProgress(localStorage) })

const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* storage full */ } }

const DAYS_KEY = 'study.days.v1', TODAY: Record<MapId, string> = { geography: 'study.today.v1', us: 'study.today.us.v1' }, BACKUP_KEY = 'study.backup.v1'
function loadDays(): string[] {
  let saved: unknown = []
  try { saved = JSON.parse(get(DAYS_KEY) ?? '[]') } catch { /* start fresh */ }
  // Older versions didn't log days, so fill in what the answers themselves show.
  const seen = Object.values(progress.data).filter((p) => p.last > 0).map((p) => dayKey(new Date(p.last)))
  return [...new Set([...(Array.isArray(saved) ? saved.filter((d) => typeof d === 'string') : []), ...seen])].sort().slice(-400)
}
export const days: { list: string[]; tenDone: Record<MapId, string>; backup: string } = $state({ list: loadDays(), tenDone: { geography: get(TODAY.geography) ?? '', us: get(TODAY.us) ?? '' }, backup: get(BACKUP_KEY) ?? '' })

const store = () => { saveProgress(localStorage, $state.snapshot(progress.data)); put(DAYS_KEY, JSON.stringify(days.list)) }

export function answer(key: string, correct: boolean) {
  progress.data[key] = recordAnswer(progress.data[key] ?? NEW_ITEM, correct, Date.now())
  const today = dayKey(new Date())
  if (!days.list.includes(today)) days.list.push(today)
  store()
}

/** Count today as played without touching what you know. */
export const playedToday = () => { const d = dayKey(new Date()); if (!days.list.includes(d)) { days.list.push(d); store() } }

export const finishToday = (map: MapId) => { days.tenDone[map] = dayKey(new Date()); put(TODAY[map], days.tenDone[map]) }

export function downloadBackup() {
  const now = new Date(), url = URL.createObjectURL(new Blob([pack({ progress: $state.snapshot(progress.data), days: $state.snapshot(days.list), sprint: loadBests() }, now)], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: `quick-study-backup-${dayKey(now)}.json` })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  days.backup = dayKey(now); put(BACKUP_KEY, days.backup)
}

export async function restoreBackup(file: File) {
  const s = combine({ progress: $state.snapshot(progress.data), days: $state.snapshot(days.list), sprint: loadBests() }, unpack(await file.text()))
  progress.data = s.progress; days.list = s.days
  saveBests(s.sprint ?? {})
  store()
}
