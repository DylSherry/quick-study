import { registerSW } from 'virtual:pwa-register'
import { fillOffline } from './offline.svelte'
import { parseHash } from './router.svelte'

declare const __VERSION__: string
declare const __BUILT__: string
export const VERSION = __VERSION__.replace(/\.0$/, '')
export const BUILT = new Date(__BUILT__).toLocaleString('en-ZA', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })

export const update = $state<{ note: string }>({ note: '' })
let ready = false
const playing = () => ['round', 'sprint'].includes(parseHash(location.hash).name)
/** Never reload in the middle of a game: wait until it's over. */
const apply = () => { if (ready && !playing()) location.reload() }

export function startUpdates() {
  registerSW({ immediate: true, onNeedReload: () => { ready = true; update.note = 'Updating…'; apply() } })
  addEventListener('hashchange', apply)
  setTimeout(fillOffline, 4000)
  addEventListener('online', fillOffline)
}

export async function checkForUpdate() {
  update.note = 'Checking…'
  try {
    const r = await navigator.serviceWorker?.getRegistration()
    if (!r) { update.note = 'Updates work once the app is saved on your phone'; return }
    await r.update()
    update.note = r.installing || r.waiting || ready ? 'Updating…' : "You're up to date"
  } catch { update.note = "Couldn't check. Are you online?" }
}
