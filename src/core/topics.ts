import type { Item } from './questions'

export type ModeId = 'learn-globe' | 'globe-find' | 'choice-quiz' | 'type-answer' | 'photo-learn'
export type ModeConfig = { id: string; mode: ModeId; label: string; prompt?: string; answer?: string }
export type TopicManifest = { id: string; name: string; itemsFile: string; groups: string[]; modes: ModeConfig[] }

/** Topic ids available in this build (public/topics/index.json). */
export async function loadTopicIndex(base = '/', fetcher: typeof fetch = fetch): Promise<string[]> {
  return (await fetcher(`${base}topics/index.json`)).json()
}

/** base: app base URL (import.meta.env.BASE_URL in the app). */
export async function loadTopic(id: string, base = '/', fetcher: typeof fetch = fetch): Promise<{ manifest: TopicManifest; items: Item[] }> {
  const root = `${base}topics/${id}/`
  const manifest: TopicManifest = await (await fetcher(`${root}manifest.json`)).json()
  const items: Item[] = await (await fetcher(`${root}${manifest.itemsFile}`)).json()
  return { manifest, items }
}
