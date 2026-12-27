// Builds a map's surface away from the main thread, so nothing on screen waits for it.
import { gunzipSync } from 'fflate'
import { buildMesh, decode } from './mesh'

addEventListener('message', async (e: MessageEvent<{ id: string; url: string }>) => {
  const { id, url } = e.data
  try {
    const res = await fetch(url)
    if (!res.ok) throw new Error(String(res.status))
    const raw = gunzipSync(new Uint8Array(await res.arrayBuffer()))
    const mesh = buildMesh(decode(new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength >> 1)))
    ;(postMessage as (m: unknown, t: Transferable[]) => void)({ id, mesh }, Object.values(mesh).map((a) => a.buffer as ArrayBuffer))
  } catch (err) { postMessage({ id, error: String(err) }) }
})
