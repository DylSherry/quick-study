import topics from 'virtual:topics'
import type { LoadedTopic, TopicManifest } from '../core/topics'
export type { LoadedTopic }

export async function getTopic(id: string): Promise<LoadedTopic> {
  if (!topics[id]) throw new Error(`No topic: ${id}`)
  return topics[id]
}
export const getAllTopics = async (): Promise<LoadedTopic[]> => Object.values(topics)

export const quizModes = (m: TopicManifest) => m.modes.filter((x) => x.mode === 'choice-quiz' || x.mode === 'globe-find' || x.mode === 'type-answer')
