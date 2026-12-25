import data from './lookalikes.json'

/** Flags with the same design. Never offered together, because nobody could tell them apart. */
export const TWINS = [['id', 'mc']]
const twin = (a: string, b: string) => TWINS.some((p) => p.includes(a) && p.includes(b))
export const lookalikes = (id: string): string[] => ((data as Record<string, string[]>)[id] ?? []).filter((x) => !twin(id, x))
export const tooAlike = twin
