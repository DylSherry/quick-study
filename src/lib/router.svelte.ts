// Hash routes: #/ #/play #/explore?c=ke #/progress #/country/ke, the same for states under #/states and #/state/us-ohio and elements under #/elements and #/element/el-fe, #/birds #/round/geography/flags?group=Africa #/learn/birds #/settings #/credits
export type MapId = 'geography' | 'us' | 'elements'
export type Route =
  | { name: 'home' | 'play' | 'progress'; map: MapId }
  | { name: 'explore'; map: MapId; place: string | null; open: boolean }
  | { name: 'birds' | 'settings' | 'credits' | 'privacy' | 'countries' }
  | { name: 'learn'; topic: string }
  | { name: 'path'; map: MapId }
  | { name: 'lesson'; map: MapId; n: number }
  | { name: 'party'; win: string }
  | { name: 'sprint'; map: MapId; group: string | null }
  | { name: 'round'; topic: string; mode: string; group: string | null }

export function parseHash(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const [a, b, c] = path.split('/').filter(Boolean), q = new URLSearchParams(query)
  if (a === 'round' && b && c) return { name: 'round', topic: b, mode: c, group: q.get('group') }
  if (a === 'learn' && !b) return { name: 'path', map: 'geography' }
  if (b === 'learn' && (a === 'elements' || a === 'states')) return { name: 'path', map: a === 'states' ? 'us' : a }
  // #/lesson/3 is an element lesson, #/lesson/world/3 and #/lesson/states/3 the others.
  if (a === 'lesson' && Number(c ?? b) >= 1) return { name: 'lesson', map: b === 'world' ? 'geography' : b === 'states' ? 'us' : 'elements', n: Number(c ?? b) - 1 }
  if (a === 'learn' && b) return { name: 'learn', topic: b }
  if (a === 'sprint') return { name: 'sprint', map: b === 'states' ? 'us' : b === 'elements' ? b : 'geography', group: q.get('group') }
  if (a === 'party' && b) return { name: 'party', win: decodeURIComponent(b) }
  if ((a === 'country' || a === 'state' || a === 'element') && b) return { name: 'explore', map: a === 'state' ? 'us' : a === 'element' ? 'elements' : 'geography', place: b, open: true }
  if (a === 'birds' || a === 'settings' || a === 'credits' || a === 'privacy' || a === 'countries') return { name: a }
  const map: MapId = a === 'states' ? 'us' : a === 'elements' ? 'elements' : 'geography', tab = map === 'geography' ? a : b
  if (tab === 'explore') return { name: 'explore', map, place: q.get('c'), open: false }
  if (tab === 'play' || tab === 'progress') return { name: tab, map }
  return { name: 'home', map }
}

type Tab = Extract<Route, { name: 'home' | 'explore' | 'progress' }> | { name: 'home' | 'progress'; map: MapId }
const first = parseHash(location.hash)
/** under: the tab the Play sheet opens over, and goes back to when closed. */
export const router = $state<{ route: Route; run: number; under: { route: Tab; hash: string } }>({ route: first, run: 0, under: tabOf(first, location.hash) })
function tabOf(r: Route, hash: string): { route: Tab; hash: string } {
  if (r.name === 'home' || r.name === 'explore' || r.name === 'progress') return { route: r as Tab, hash: hash || '#/' }
  const map: MapId = 'map' in r ? r.map : 'geography'
  return { route: { name: 'home', map }, hash: tabLink(map, 'home') }
}
addEventListener('hashchange', () => {
  const r = parseHash(location.hash)
  if (r.name !== 'play' || r.map !== router.under.route.map) router.under = tabOf(r, location.hash)
  router.route = r; router.run++
})

export function go(hash: string) { location.hash = hash }
export const sprintLink = (map: MapId, group?: string | null) => `#/sprint${map === 'us' ? '/states' : map === 'elements' ? '/elements' : ''}${group ? `?group=${encodeURIComponent(group)}` : ''}`
export const lessonLink = (map: MapId, n: number) => `#/lesson/${map === 'geography' ? 'world/' : map === 'us' ? 'states/' : ''}${n + 1}`
export const learnLink = (map: MapId) => `#/${map === 'us' ? 'states/' : map === 'elements' ? 'elements/' : ''}learn`
export const roundLink = (topic: string, mode: string, group?: string | null) => `#/round/${topic}/${mode}${group ? `?group=${encodeURIComponent(group)}` : ''}`
export function tabLink(map: MapId, tab: 'home' | 'explore' | 'progress' | 'play') { return `#/${[map === 'us' ? 'states' : map === 'elements' && 'elements', tab !== 'home' && tab].filter(Boolean).join('/')}` }
export const placeLink = (map: MapId, id: string | null, open = false) => (open && id ? `#/${map === 'us' ? 'state' : map === 'elements' ? 'element' : 'country'}/${id}` : `${tabLink(map, 'explore')}${id ? `?c=${id}` : ''}`)
/** Go there without adding a step to the back button. */
export function swap(hash: string) { location.replace(hash) }
