import { test, expect } from 'vitest'
import { pct } from '../../src/lib/format'
test('pct shows <1% for tiny non-zero progress', () => {
  expect(pct(0)).toBe('0%'); expect(pct(0.004)).toBe('<1%'); expect(pct(0.62)).toBe('62%'); expect(pct(1)).toBe('100%')
})
