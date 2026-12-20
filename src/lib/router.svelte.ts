// Minimal hash router: #/ , #/t/geography , #/t/geography/flags?group=Africa , #/settings , #/credits
export type Route =
  | { name: 'home' }
  | { name: 'topic'; topic: string }
  | { name: 'play'; topic: string; modeId: string; group: string | null }
  | { name: 'settings' }
  | { name: 'credits' }

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const parts = path.split('/').filter(Boolean)
  const group = new URLSearchParams(query).get('group')
  if (parts[0] === 't' && parts[1] && parts[2]) return { name: 'play', topic: parts[1], modeId: parts[2], group }
  if (parts[0] === 't' && parts[1]) return { name: 'topic', topic: parts[1] }
  if (parts[0] === 'settings') return { name: 'settings' }
  if (parts[0] === 'credits') return { name: 'credits' }
  return { name: 'home' }
}

export const router = $state({ route: parseHash(location.hash) })
addEventListener('hashchange', () => (router.route = parseHash(location.hash)))

export function go(hash: string) {
  location.hash = hash
}
