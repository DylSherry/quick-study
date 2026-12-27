// Each map's surface, built once and kept.
import type { Mesh } from '../globe/mesh'
import type { MapId } from './router.svelte'

type Id = Exclude<MapId, 'elements'>
const done = new Map<Id, Mesh>(), going = new Map<Id, Promise<Mesh>>()
const url = (id: Id) => new URL(`${import.meta.env.BASE_URL}topics/${id}/globe.bin`, location.href).href

let worker: Worker | null | undefined
const waiting = new Map<string, { yes: (m: Mesh) => void; no: (e: Error) => void }>()
function helper(): Worker | null {
  if (worker !== undefined) return worker
  try {
    worker = new Worker(new URL('../globe/mesh.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); e.data.error ? w?.no(new Error(e.data.error)) : w?.yes(e.data.mesh) }
    // It couldn't start at all: build here instead.
    worker.onerror = () => { worker = null; waiting.forEach((w) => w.no(new Error('no-worker'))); waiting.clear() }
  } catch { worker = null }
  return worker
}
async function here(id: Id): Promise<Mesh> {
  const [{ gunzipSync }, { buildMesh, decode }, res] = await Promise.all([import('fflate'), import('../globe/mesh'), fetch(url(id))])
  if (!res.ok) throw new Error(String(res.status))
  const raw = gunzipSync(new Uint8Array(await res.arrayBuffer()))
  return buildMesh(decode(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1)))
}
export const meshNow = (id: Id) => done.get(id)
export function meshFor(id: Id): Promise<Mesh> {
  let p = going.get(id)
  if (!p) {
    const w = helper()
    p = (w ? new Promise<Mesh>((yes, no) => { waiting.set(id, { yes, no }); w.postMessage({ id, url: url(id) }) }).catch((e) => { if (e.message === 'no-worker') return here(id); throw e }) : here(id))
      .then((m) => { done.set(id, m); return m })
    going.set(id, p)
    p.catch(() => going.delete(id)) // so the next try starts afresh
  }
  return p
}
