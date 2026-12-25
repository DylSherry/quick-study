import type { RGB, Theme } from './engine'

export const HUES: Record<string, RGB> = {
  Africa: [245, 158, 11], Europe: [59, 130, 246], Asia: [240, 82, 118], Americas: [16, 185, 129], Oceania: [139, 92, 246],
}
export const STATE_HUES: Record<string, RGB> = { Northeast: [139, 92, 246], Midwest: [245, 158, 11], South: [240, 82, 118], West: [16, 185, 129] }
export const css = (c: RGB) => `rgb(${c.join(' ')})`
export const hue = (group: string) => css(HUES[group] ?? STATE_HUES[group] ?? [37, 99, 235])

type Look = { t: Theme; land: RGB; other: RGB; faded: RGB }
export const LOOKS: Record<'light' | 'dark', Look> = {
  light: { t: { page: [244, 245, 249], surface: [255, 255, 255], ocean: [221, 232, 245], border: [255, 255, 255], tick: [221, 225, 233], accent: [37, 99, 235], shadow: 0.1 }, land: [168, 180, 197], other: [196, 205, 217], faded: [214, 220, 229] },
  dark: { t: { page: [13, 17, 23], surface: [27, 34, 43], ocean: [20, 33, 49], border: [13, 17, 23], tick: [52, 62, 75], accent: [96, 165, 250], shadow: 0.5 }, land: [92, 107, 126], other: [66, 78, 94], faded: [74, 86, 103] },
}
export const mix = (a: RGB, b: RGB, k: number): RGB => a.map((v, i) => Math.round(v * k + b[i] * (1 - k))) as RGB

/** Where the camera goes for each continent: lon, lat, zoom. */
export const VIEWS: Record<string, [number, number, number]> = {
  Africa: [18, 3, 1.25], Europe: [16, 53, 2.3], Asia: [88, 32, 1.2], Americas: [-80, 8, 1], Oceania: [158, -16, 1.4],
  Northeast: [-74, 42.6, 5.4], Midwest: [-90, 42.5, 3.4], South: [-88, 33, 3.1], West: [-114, 41, 2.9],
}
/** All of North America, from Alaska to Mexico. */
export const NORTH_AMERICA: [number, number, number] = [-102, 45, 2.3]
