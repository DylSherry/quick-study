import { cleanBests, type Bests } from '../core/sprint'
const KEY = 'study.sprint.v1'
export function loadBests(): Bests { try { return cleanBests(JSON.parse(localStorage.getItem(KEY) ?? '{}')) } catch { return {} } }
export function saveBests(b: Bests) { try { localStorage.setItem(KEY, JSON.stringify(b)) } catch { /* storage full */ } }
