// @ts-nocheck
// Keeps the whole app on the phone, so it opens and plays without internet.
import { saveAll } from './core/offline'

const FILES = self.__WB_MANIFEST, CACHE = 'quick-study-files'
// Files whose names don't change carry their version in the key, so an update only downloads what's different.
const key = (f) => new URL(f.revision ? `${f.url}?v=${f.revision}` : f.url, self.location).href
const keys = new Map(FILES.map((f) => [key(f), new URL(f.url, self.location).href]))
const byPath = new Map([...keys].map(([k, u]) => [new URL(u).pathname, k]))
const HOME = byPath.get(new URL('index.html', self.location).pathname)

/** Two hundred small downloads take far longer than one, so the flags come as a bundle. */
async function unpackFlags(c) {
  const have = new Set((await c.keys()).map((r) => r.url))
  const need = [...keys].filter(([k, u]) => u.endsWith('.svg') && u.includes('/flags/') && !have.has(k))
  if (need.length < 20) return
  const r = await fetch(new URL('flags/all.json', self.location), { cache: 'no-cache' })
  if (!r.ok) return
  const pack = new Map(Object.entries(await r.json()).map(([f, svg]) => [new URL(f, self.location).href, svg]))
  await Promise.all(need.map(([k, u]) => pack.has(u) && c.put(k, new Response(pack.get(u), { headers: { 'content-type': 'image/svg+xml' } }))))
}

let opened = null
const store = () => (opened ??= caches.open(CACHE).catch((e) => { opened = null; throw e }))
let busy = null
/** Returns how many files are still missing. */
function fill() {
  return (busy ??= (async () => {
    const c = await caches.open(CACHE)
    await unpackFlags(c).catch(() => {}) // if the bundle fails, they are fetched one by one below
    const left = await saveAll([...keys.keys()], {
      has: async (k) => !!(await c.match(k)),
      save: async (k) => { const r = await fetch(keys.get(k), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${r.status} ${k}`); await c.put(k, r) },
    })
    return left.length
  })().finally(() => (busy = null)))
}

self.addEventListener('install', (e) => {
  self.skipWaiting()
  // What was saved stays saved, so if this stops halfway the next visit carries on from there.
  e.waitUntil(fill().then((n) => { if (n) throw new Error(`${n} files missing`) }))
})

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await self.clients.claim()
  for (const n of await caches.keys()) if (n.startsWith('workbox-')) await caches.delete(n)
  const c = await caches.open(CACHE)
  for (const r of await c.keys()) if (!keys.has(r.url)) await c.delete(r)
})()))

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return
  const k = byPath.get(u.pathname) ?? (e.request.mode === 'navigate' ? HOME : undefined)
  if (!k) return
  e.respondWith((async () => {
    const c = await store(), hit = await c.match(k)
    if (hit) return hit
    const r = await fetch(e.request)
    if (r.ok && r.type === 'basic') e.waitUntil(c.put(k, r.clone()))
    return r
  })())
})

// The app asks how it's going, and to repair anything the phone has cleared away.
self.addEventListener('message', (e) => {
  if (e.data === 'fill') e.waitUntil(fill())
  if (e.data === 'status') e.waitUntil((async () => {
    const have = new Set((await (await caches.open(CACHE)).keys()).map((r) => r.url))
    e.ports[0]?.postMessage({ saved: [...keys.keys()].filter((k) => have.has(k)).length, total: keys.size })
  })())
})
