// Small sounds made on the fly, off unless switched on. The note climbs as your run grows.
import { settings } from './settings.svelte'
let ctx: AudioContext | undefined
const SCALE = [0, 2, 4, 7, 9]
const pitch = (step: number) => 440 * 2 ** ((SCALE[step % 5] + 12 * Math.floor(step / 5)) / 12)

function note(freq: number, at: number, len: number, vol: number) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
  o.type = 'triangle'; o.frequency.value = freq
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len)
}
function on() {
  if (!settings.sound) return false
  try { ctx ??= new AudioContext(); void ctx.resume() } catch { return false }
  return true
}
export const ding = (run: number) => { if (on()) note(pitch(Math.min(run, 12)), 0, 0.22, 0.14) }
export const thud = () => { if (on()) note(165, 0, 0.2, 0.12) }
export const fanfare = () => { if (on()) [0, 2, 3, 5, 7].forEach((s, i) => note(pitch(s), i * 0.11, 0.45, 0.13)) }
