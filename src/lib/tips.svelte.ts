// Small hints that go away once you've got the idea.
const KEY = 'study.tips.v1', ENOUGH = 3
let skips = $state((() => { try { return Number(localStorage.getItem(KEY)) || 0 } catch { return 0 } })())
export const tips = { get tap() { return skips < ENOUGH } }
/** They tapped to move on, so they know. */
export function skipped() { if (skips >= ENOUGH) return; skips++; try { localStorage.setItem(KEY, String(skips)) } catch { /* fine */ } }
