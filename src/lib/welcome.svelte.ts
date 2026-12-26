import { progress } from './progress.svelte'
const KEY = 'study.welcome.v1'
const seen = (() => { try { return !!localStorage.getItem(KEY) } catch { return true } })()
/** Shown once, to someone who hasn't played yet. */
export const welcome = $state({ open: !seen && !Object.keys(progress.data).length })
export function closeWelcome() { welcome.open = false; try { localStorage.setItem(KEY, '1') } catch { /* fine */ } }
