export type Item = { id: string; group: string; [field: string]: unknown }
export type ChoiceQuestion = { itemId: string; prompt: string; options: string[]; answerIndex: number }

/** Mulberry32: small deterministic RNG for tests and reproducible rounds. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function makeChoiceQuestion(
  item: Item,
  pool: Item[],
  promptField: string,
  answerField: string,
  rng: () => number,
  /** Ids to use as wrong answers first, such as lookalike flags. */
  prefer: string[] = [],
  /** Never offer these beside the answer. */
  avoid: (id: string) => boolean = () => false,
): ChoiceQuestion {
  const answer = String(item[answerField])
  const seen = new Set([answer])
  const distractors: string[] = []
  const take = (candidates: Item[]) => {
    for (const c of shuffle(candidates, rng)) {
      if (distractors.length >= 3) return
      const text = String(c[answerField])
      if (!seen.has(text)) {
        seen.add(text)
        distractors.push(text)
      }
    }
  }
  const others = pool.filter((p) => p.id !== item.id && !avoid(p.id))
  take(others.filter((p) => prefer.includes(p.id)))
  take(others.filter((p) => p.group === item.group))
  take(others)
  const options = shuffle([answer, ...distractors], rng)
  return { itemId: item.id, prompt: String(item[promptField]), options, answerIndex: options.indexOf(answer) }
}
