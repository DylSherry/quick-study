import { test, expect } from 'vitest'
import { render } from '@testing-library/svelte'
import SegBar from '../../src/lib/SegBar.svelte'

test('SegBar shows right/wrong per answered question, current, and remaining', () => {
  const { container } = render(SegBar, { props: { results: [true, false, true], total: 10 } })
  const segs = [...container.querySelectorAll('.segbar > span')].map((s) => s.className.replace(/svelte-\S+/, '').trim())
  expect(segs).toHaveLength(10)
  expect(segs.slice(0, 4)).toEqual(['good', 'bad', 'good', 'now'])
  expect(segs.slice(4).every((c) => c === '')).toBe(true)
})
