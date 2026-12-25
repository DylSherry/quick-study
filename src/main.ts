import { mount } from 'svelte'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-ext-700.css'
import './theme/tokens.css'
import './theme/base.css'
import App from './App.svelte'

// Picks up a new version by itself the next time the app is opened.
registerSW({ immediate: true })
export default mount(App, { target: document.getElementById('app')! })
