import { mount } from 'svelte'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import GlobeTest from './GlobeTest.svelte'

export default mount(GlobeTest, { target: document.getElementById('app')! })
