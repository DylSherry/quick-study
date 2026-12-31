import { mount } from 'svelte'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-ext-700.css'
import './theme/tokens.css'
import './theme/base.css'
import App from './App.svelte'
import { textSize } from './lib/textSize'
import { startUpdates } from './lib/update.svelte'

// iPhones only show a button as pressed if someone is listening for touches.
addEventListener('touchstart', () => {}, { passive: true })
// Phones that installed an earlier version, before it asked to stay upright. Most browsers only allow this in the installed app.
const hold = () => { if (matchMedia('(display-mode: standalone)').matches) (screen.orientation as { lock?: (o: string) => Promise<void> } | undefined)?.lock?.('portrait').catch(() => { /* not allowed here */ }) }
hold(); document.addEventListener('visibilitychange', () => { if (!document.hidden) hold() })
textSize(); addEventListener('resize', textSize); document.addEventListener('visibilitychange', () => { if (!document.hidden) textSize() })
startUpdates()
export default mount(App, { target: document.getElementById('app')! })
