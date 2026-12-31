import { clean, mergeProgress, upgrade, type ProgressMap } from './progressStore'
import { cleanLog, mergeLog, type Log } from './log'
import { cleanBests, mergeBests, type Bests } from './sprint'

export type Saved = { progress: ProgressMap; days: string[]; sprint?: Bests; log?: Log }
const APP = 'quick-study'

export const pack = (s: Saved, now: Date) => JSON.stringify({ app: APP, version: 2, savedAt: now.toISOString(), ...s })

/** Read a backup file. Throws a plain message if it isn't one. */
export function unpack(text: string): Saved {
  let f: any
  try { f = JSON.parse(text) } catch { throw new Error("That file isn't a Quick Study backup.") }
  if (f?.app !== APP) throw new Error("That file isn't a Quick Study backup.")
  const progress = f.version === 1 ? upgrade(f.progress) : clean(f.progress)
  const sprint = cleanBests(f.sprint), hasBests = Object.keys(sprint).length > 0
  if (!Object.keys(progress).length && !hasBests) throw new Error('That backup is empty.')
  return { progress, days: Array.isArray(f.days) ? f.days.filter((d: unknown) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)) : [], ...(hasBests && { sprint }), ...(f.log && { log: cleanLog(f.log) }) }
}

/** Restoring only adds: whichever record is newer wins, so it can't wipe recent progress. */
export const combine = (a: Saved, b: Saved): Saved => ({ progress: mergeProgress(a.progress, b.progress), days: [...new Set([...a.days, ...b.days])].sort(), ...((a.sprint || b.sprint) && { sprint: mergeBests(a.sprint ?? {}, b.sprint ?? {}) }), ...((a.log || b.log) && { log: mergeLog(a.log ?? {}, b.log ?? {}) }) })
