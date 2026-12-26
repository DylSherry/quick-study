/** Is everything on the phone yet? saved and total count files. */
export const offline = $state<{ saved: number; total: number; none: boolean }>({ saved: 0, total: 0, none: !('serviceWorker' in navigator) })

const worker = async () => { const r = await navigator.serviceWorker?.getRegistration(); return { r, w: r?.installing ?? r?.active ?? r?.waiting } }

export async function checkOffline() {
  const { w } = await worker()
  if (!w) return
  const ch = new MessageChannel()
  ch.port1.onmessage = (e) => Object.assign(offline, e.data)
  w.postMessage('status', [ch.port2])
}
/** Fetch whatever is missing: carry on a first download that was cut off, or repair a cleared one. */
export async function fillOffline() {
  if (!navigator.onLine) return
  const { r } = await worker()
  r?.active?.postMessage('fill')
  if (r && !r.active && !r.installing) await r.update().catch(() => {})
}
