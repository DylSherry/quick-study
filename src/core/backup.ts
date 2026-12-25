import { clean, mergeProgress, upgrade, type ProgressMap } from './progressStore'

export type Saved = { progress: ProgressMap; days: string[] }
const APP = 'quick-study'

export const pack = (s: Saved, now: Date) => JSON.stringify({ app: APP, version: 2, savedAt: now.toISOString(), ...s })

/** Read a backup file. Throws a plain message if it isn't one. */
export function unpack(text: string): Saved {
  let f: any
  try { f = JSON.parse(text) } catch { throw new Error("That file isn't a Quick Study backup.") }
  if (f?.app !== APP) throw new Error("That file isn't a Quick Study backup.")
  const progress = f.version === 1 ? upgrade(f.progress) : clean(f.progress)
  if (!Object.keys(progress).length) throw new Error('That backup is empty.')
  return { progress, days: Array.isArray(f.days) ? f.days.filter((d: unknown) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d)) : [] }
}

/** Restoring only adds: whichever record is newer wins, so it can't wipe recent progress. */
export const combine = (a: Saved, b: Saved): Saved => ({ progress: mergeProgress(a.progress, b.progress), days: [...new Set([...a.days, ...b.days])].sort() })
