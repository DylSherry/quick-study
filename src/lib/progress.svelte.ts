import { addTo, cleanLog, type Log } from '../core/log'
import { cleared } from '../core/reset'
import { combine, pack, unpack } from '../core/backup'
import { loadBests, saveBests } from './sprintBests'
import type { MapId } from './router.svelte'
import { splitLessons } from '../core/lessons'
import { dayKey } from '../core/days'
import { shouldRemind } from '../core/reminder'
import { platform } from '../core/install'
import { loadProgress, saveProgress, type ProgressMap } from '../core/progressStore'
import { recordAnswer, NEW_ITEM } from '../core/mastery'

// One time only: take what 1.16's lessons added back out of the discovered elements. The old record is kept beside it.
try {
  if (!localStorage.getItem('study.lessons.split')) {
    const old = loadProgress(localStorage), next = splitLessons(old, Date.UTC(2026, 11, 27, 11, 15))
    if (next) { localStorage.setItem('study.progress.before-split', JSON.stringify({ version: 2, data: old })); saveProgress(localStorage, next) }
    localStorage.setItem('study.lessons.split', '1')
  }
} catch { /* storage blocked: nothing to move */ }
// Kept as one plain object, swapped for a new one on each answer: every total and colour reads all of it, so reading must be cheap.
let data = $state.raw<ProgressMap>(loadProgress(localStorage))
export const progress = { get data() { return data }, set data(v: ProgressMap) { data = v } }

const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* storage full */ } }

const DAYS_KEY = 'study.days.v1', TODAY: Record<MapId, string> = { geography: 'study.today.v1', us: 'study.today.us.v1', elements: 'study.today.elements.v1' }, BACKUP_KEY = 'study.backup.v1'
function loadDays(): string[] {
  let saved: unknown = []
  try { saved = JSON.parse(get(DAYS_KEY) ?? '[]') } catch { /* start fresh */ }
  // Older versions didn't log days, so fill in what the answers themselves show.
  const seen = Object.values(progress.data).filter((p) => p.last > 0).map((p) => dayKey(new Date(p.last)))
  return [...new Set([...(Array.isArray(saved) ? saved.filter((d) => typeof d === 'string') : []), ...seen])].sort().slice(-400)
}
export const days: { list: string[]; tenDone: Record<MapId, string>; backup: string } = $state({ list: loadDays(), tenDone: { geography: get(TODAY.geography) ?? '', us: get(TODAY.us) ?? '', elements: get(TODAY.elements) ?? '' }, backup: get(BACKUP_KEY) ?? '' })

const LOG_KEY = 'study.log.v1'
let logged = $state.raw<Log>((() => { try { return cleanLog(JSON.parse(get(LOG_KEY) ?? '{}')) } catch { return {} } })())
/** Right answers and new ones by day, for the weekly summary. */
export const log = { get data() { return logged } }

let unsaved = false
const flush = () => { if (!unsaved) return; unsaved = false; saveProgress(localStorage, data); put(DAYS_KEY, JSON.stringify(days.list)); put(LOG_KEY, JSON.stringify(logged)) }
/** Save once the screen has shown the answer. Closing or leaving the app saves on the spot. */
const store = () => { if (!unsaved) { unsaved = true; setTimeout(flush, 30) } }
addEventListener('pagehide', flush)
document.addEventListener('visibilitychange', () => { if (document.hidden) flush() })

const where = platform(navigator.userAgent, navigator.maxTouchPoints)
let asked = false
/** Ask the browser not to clear this away when space runs low. Firefox would interrupt with a question, so leave it. */
function keep() { if (asked || /Firefox/.test(navigator.userAgent)) return; asked = true; navigator.storage?.persist?.().catch(() => {}) }

/** counts: goes in the weekly summary, as something new or not. */
export function answer(key: string, correct: boolean, counts?: 'new' | 'known') {
  data = { ...data, [key]: recordAnswer(data[key] ?? NEW_ITEM, correct, Date.now()) }
  const today = dayKey(new Date())
  if (counts) logged = addTo(logged, today, correct, correct && counts === 'new')
  if (!days.list.includes(today)) days.list.push(today)
  store(); keep()
}

/** Count today as played without touching what you know. */
export const playedToday = () => { const d = dayKey(new Date()); if (!days.list.includes(d)) { days.list.push(d); store() } }

export const finishToday = (map: MapId) => { days.tenDone[map] = dayKey(new Date()); put(TODAY[map], days.tenDone[map]) }

/** Resolves to true once saved, or false if they backed out. */
export async function saveBackup(): Promise<boolean> {
  const now = new Date(), name = `quick-study-backup-${dayKey(now)}.json`
  const file = new File([pack({ progress: progress.data, days: $state.snapshot(days.list), sprint: loadBests(), log: logged }, now)], name, { type: 'application/json' })
  // An iPhone app on the home screen can't download, but it can hand the file to Files or iCloud.
  if (where.startsWith('ios') && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) } catch (e) { if ((e as Error).name === 'AbortError') return false; download(file) }
  } else download(file)
  days.backup = dayKey(now); put(BACKUP_KEY, days.backup)
  return true
}
function download(file: File) {
  const url = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: url, download: file.name })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

const LATER_KEY = 'study.backup.later.v1'
export const remindLater = () => put(LATER_KEY, dayKey(new Date()))
export const backupDue = () => shouldRemind({ learned: Object.values(progress.data).filter((p) => p.right > 0).length, played: days.list, saved: days.backup, later: get(LATER_KEY) ?? '', today: dayKey(new Date()) })

/** Everything learned goes, and the app opens again as new. */
export function startOver() {
  unsaved = false
  try { for (const k of cleared(Object.keys(localStorage))) localStorage.removeItem(k) } catch { /* nothing stored */ }
  history.replaceState(null, '', '#/'); location.reload()
}

export async function restoreBackup(file: File) {
  const s = combine({ progress: progress.data, days: $state.snapshot(days.list), sprint: loadBests(), log: logged }, unpack(await file.text()))
  progress.data = s.progress; days.list = s.days
  saveBests(s.sprint ?? {}); logged = s.log ?? {}
  store(); flush()
}
