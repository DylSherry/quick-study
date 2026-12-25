import { test, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/svelte'
import Results from '../../src/screens/Results.svelte'

afterEach(cleanup)
const base = { score: 8, total: 10, won: [], learned: [], back: 0, unit: 'countries', onAgain: () => {}, onDone: () => {} }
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
test('says when a miss was fixed later, and when new ones need another day', () => {
  render(Results, { props: { ...base, learned: [{ id: 'pe', name: 'Peru', image: null }], won: [{ id: 'ke', name: 'Kenya', image: null }], misses: [{ title: 'Chad', image: null, given: 'You said Mali', fixed: true }] } })
  expect(screen.getByText('You said Mali, then got it')).toBeTruthy()
  expect(screen.getByText('1 country learned')).toBeTruthy()
  expect(screen.getByText('Get it right again tomorrow to keep it.')).toBeTruthy()
})
