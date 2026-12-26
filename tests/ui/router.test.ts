import { test, expect } from 'vitest'
import { parseHash, tabLink, placeLink } from '../../src/lib/router.svelte'
test('world and states have the same screens, kept apart', () => {
  for (const map of ['geography', 'us'] as const) {
    for (const tab of ['home', 'play', 'progress', 'explore'] as const) expect(parseHash(tabLink(map, tab))).toMatchObject({ name: tab, map })
    expect(parseHash(placeLink(map, 'x'))).toEqual({ name: 'explore', map, place: 'x', open: false })
    expect(parseHash(placeLink(map, 'x', true))).toEqual({ name: 'explore', map, place: 'x', open: true })
  }
  expect(parseHash('#/')).toEqual({ name: 'home', map: 'geography' })
})
