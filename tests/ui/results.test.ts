import { test, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import Results from '../../src/screens/Results.svelte'

const base = { score: 8, total: 10, won: [], back: 0, unit: 'countries', onAgain: () => {}, onDone: () => {} }
test('lists each miss with the right answer and what you said', () => {
  render(Results, { props: { ...base, misses: [{ title: 'Peru: Lima', image: null, given: 'You said Quito' }] } })
  expect(screen.getByText('8')).toBeTruthy()
  expect(screen.getByText('Peru: Lima')).toBeTruthy()
  expect(screen.getByText('You said Quito')).toBeTruthy()
})
test('one new country is singular', () => {
  render(Results, { props: { ...base, misses: [], won: [{ id: 'ke', name: 'Kenya', image: null }] } })
  expect(screen.getByText('1 new country')).toBeTruthy()
})
