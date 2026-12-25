// Hash routes: #/ #/play #/explore?c=ke #/progress #/birds #/round/geography/flags?group=Africa #/learn/birds #/settings #/credits
export type Route =
  | { name: 'home' | 'play' | 'progress' | 'birds' | 'states' | 'settings' | 'credits' }
  | { name: 'explore'; country: string | null }
  | { name: 'learn'; topic: string }
  | { name: 'party'; win: string }
  | { name: 'sprint'; group: string | null }
  | { name: 'round'; topic: string; mode: string; group: string | null }

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const [a, b, c] = path.split('/').filter(Boolean), q = new URLSearchParams(query)
  if (a === 'round' && b && c) return { name: 'round', topic: b, mode: c, group: q.get('group') }
  if (a === 'learn' && b) return { name: 'learn', topic: b }
  if (a === 'sprint') return { name: 'sprint', group: q.get('group') }
  if (a === 'party' && b) return { name: 'party', win: decodeURIComponent(b) }
  if (a === 'explore') return { name: 'explore', country: q.get('c') }
  if (a === 'play' || a === 'progress' || a === 'birds' || a === 'states' || a === 'settings' || a === 'credits') return { name: a }
  return { name: 'home' }
}

export const router = $state({ route: parseHash(location.hash), run: 0 })
addEventListener('hashchange', () => { router.route = parseHash(location.hash); router.run++ })

export function go(hash: string) { location.hash = hash }
export const roundLink = (topic: string, mode: string, group?: string | null) => `#/round/${topic}/${mode}${group ? `?group=${encodeURIComponent(group)}` : ''}`
