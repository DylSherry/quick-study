import { loadTopic, loadTopicIndex, type TopicManifest } from '../core/topics'
import type { Item } from '../core/questions'

export type LoadedTopic = { manifest: TopicManifest; items: Item[] }
const cache = new Map<string, Promise<LoadedTopic>>()
const base = import.meta.env.BASE_URL

export function getTopic(id: string): Promise<LoadedTopic> {
  if (!cache.has(id)) cache.set(id, loadTopic(id, base))
  return cache.get(id)!
}

export async function getAllTopics(): Promise<LoadedTopic[]> {
  const ids = await loadTopicIndex(base)
  return Promise.all(ids.map(getTopic))
}

export const quizModes = (m: TopicManifest) => m.modes.filter((x) => x.mode === 'choice-quiz' || x.mode === 'globe-find' || x.mode === 'type-answer')
