import { loadProgress, saveProgress, type ProgressMap } from '../core/progressStore'
import { recordAnswer, NEW_ITEM, averageMastery } from '../core/mastery'

export const progress: { data: ProgressMap } = $state({ data: loadProgress(localStorage) })

export const keyFor = (topic: string, modeId: string) => (itemId: string) => `${topic}/${modeId}/${itemId}`

export function answer(key: string, correct: boolean) {
  progress.data[key] = recordAnswer(progress.data[key] ?? NEW_ITEM, correct, Date.now())
  saveProgress(localStorage, $state.snapshot(progress.data))
}

/** Topic mastery = average over every (quiz mode × item) pair. */
export function topicMastery(topic: string, modeIds: string[], itemIds: string[]): number {
  const ps = modeIds.flatMap((m) => itemIds.map((id) => progress.data[`${topic}/${m}/${id}`] ?? NEW_ITEM))
  return averageMastery(ps, Date.now())
}
