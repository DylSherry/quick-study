import { mount } from 'svelte'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-ext-700.css'
import './theme/tokens.css'
import './theme/base.css'
import App from './App.svelte'
import { startUpdates } from './lib/update.svelte'

// iPhones only show a button as pressed if someone is listening for touches.
addEventListener('touchstart', () => {}, { passive: true })
startUpdates()
export default mount(App, { target: document.getElementById('app')! })
