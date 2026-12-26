import type { Item } from './questions'


export type ModeId = 'learn-globe' | 'globe-find' | 'choice-quiz' | 'type-answer' | 'photo-learn'
export type ModeConfig = { id: string; mode: ModeId; label: string; prompt?: string; answer?: string }
export type TopicManifest = { id: string; name: string; itemsFile: string; groups: string[]; modes: ModeConfig[] }
export type LoadedTopic = { manifest: TopicManifest; items: Item[] }
