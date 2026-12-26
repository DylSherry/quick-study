import { test, expect } from 'vitest'
import { render } from '@testing-library/svelte'
import SegBar from '../../src/lib/SegBar.svelte'

const segs = (props: any) => [...render(SegBar, { props }).container.querySelectorAll('.segbar > span')].map((s) => s.className.replace(/svelte-\S+/, '').trim())
test('shows right, wrong, fixed, the current question and what is left', () => {
  expect(segs({ results: ['good', 'bad', 'fixed'], total: 6 })).toEqual(['good', 'bad', 'fixed', 'now', '', ''])
})
test('no current marker while a missed question is being repeated', () => {
  expect(segs({ results: ['good', 'bad'], total: 4, asking: false })).toEqual(['good', 'bad', '', ''])
})
test('marks the missed question being retried', () => {
  expect(segs({ results: ['good', 'bad', 'bad'], total: 3, asking: false, retrying: 1 })).toEqual(['good', 'bad retry', 'bad'])
})
