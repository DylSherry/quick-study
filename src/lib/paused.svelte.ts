import { parse, type Paused } from '../core/paused'
const KEY = 'study.paused.v1'
const read = () => { try { return parse(localStorage.getItem(KEY), Date.now()) } catch { return null } }
let now = $state.raw<Paused | null>(read())
/** The round or lesson left halfway, if there is one. */
export const paused = { get it() { return now } }
export function pauseAt(p: Paused) { now = p; try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* it just can't be resumed */ } }
export function forget() { now = null; try { localStorage.removeItem(KEY) } catch { /* fine */ } }
export const halfRound = (topic: string, mode: string, group: string | null) => { const p = read(); return p?.kind === 'round' && p.topic === topic && p.mode === mode && p.group === group ? p : null }
export const halfLesson = (topic: string, n: number) => { const p = read(); return p?.kind === 'lesson' && p.topic === topic && p.n === n ? p : null }
