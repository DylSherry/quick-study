import { platform } from '../core/install'

export const where = platform(navigator.userAgent, navigator.maxTouchPoints)
/** Already opened from its own icon? */
export const installed = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || (navigator as any).standalone === true

const KEY = 'study.install.v1'
const seen = (() => { try { return !!localStorage.getItem(KEY) } catch { return true } })()
// Shown by itself once, on a phone, to someone who opened the link in a browser.
export const guide = $state({ open: !installed && !seen && where !== 'desktop', canPrompt: !!(window as any).__install, added: false })
addEventListener('beforeinstallprompt', () => (guide.canPrompt = true))
addEventListener('appinstalled', () => { guide.added = true; guide.canPrompt = false })

export function closeGuide() { guide.open = false; try { localStorage.setItem(KEY, '1') } catch { /* fine */ } }
export async function promptInstall() {
  const e = (window as any).__install
  if (!e) return
  await e.prompt()
  // The browser allows one use per offer.
  ;(window as any).__install = null; guide.canPrompt = false
  if ((await e.userChoice)?.outcome === 'accepted') guide.added = true
}

export const LINK = 'https://dylsherry.github.io/quick-study/'
/** Returns what happened, so the button can say so. */
export async function shareApp(): Promise<string> {
  try {
    if (navigator.share) { await navigator.share({ title: 'Quick Study', text: 'Learn every country, flag and capital.', url: LINK }); return '' }
    await navigator.clipboard.writeText(LINK)
    return 'Link copied'
  } catch (e) { return (e as Error).name === 'AbortError' ? '' : LINK }
}
