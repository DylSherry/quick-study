import { settings } from './settings.svelte'

/** Phones only. iPhones, and Firefox, don't let a web app do it. */
export const canBuzz = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches
export const buzz = (p: number | number[]) => { if (canBuzz && settings.buzz) navigator.vibrate(p) }
