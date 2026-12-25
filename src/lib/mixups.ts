// Remembers which countries you confuse, so they turn up together until you can tell them apart.
const KEY = 'study.mixups.v1'
let map: Record<string, string[]> = {}
try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) map = v } catch { /* start fresh */ }

const add = (a: string, b: string) => { map[a] = [b, ...(Array.isArray(map[a]) ? map[a] : []).filter((x) => x !== b)].slice(0, 3) }
export function mixed(a: string, b: string) {
  add(a, b); add(b, a)
  try { localStorage.setItem(KEY, JSON.stringify(map)) } catch { /* storage full */ }
}
export const mixupsOf = (id: string): string[] => (Array.isArray(map[id]) ? map[id] : [])
