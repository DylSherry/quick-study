type How = { has: (u: string) => Promise<boolean>; save: (u: string) => Promise<unknown>; lanes?: number; tries?: number; wait?: number }
/** Save every file, several at a time, skipping what is already there. Returns the ones that couldn't be saved. */
export async function saveAll(urls: string[], { has, save, lanes = 24, tries = 3, wait = 600 }: How): Promise<string[]> {
  const queue = [...urls], left: string[] = []
  const lane = async () => {
    for (let u = queue.shift(); u !== undefined; u = queue.shift()) {
      if (await has(u)) continue
      for (let n = 1; ; n++) {
        try { await save(u); break } catch { if (n >= tries) { left.push(u); break } }
        await new Promise((r) => setTimeout(r, wait * n))
      }
    }
  }
  await Promise.all(Array.from({ length: lanes }, lane))
  return left
}
