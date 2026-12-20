import { test, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import Results from '../../src/screens/Results.svelte'

test('Results lists each missed item with its correct answer', () => {
  render(Results, {
    props: {
      score: 8, total: 10,
      misses: [
        { label: 'Peru', image: null, correct: 'Lima', given: 'Quito' },
        { label: 'Chad', image: null, correct: "N'Djamena", given: 'Bamako' },
      ],
      onAgain: () => {}, onBack: () => {},
    },
  })
  expect(screen.getByText('8 / 10')).toBeTruthy()
  expect(screen.getByText('Lima')).toBeTruthy()
  expect(screen.getByText("N'Djamena")).toBeTruthy()
  expect(screen.getByText('Quito')).toBeTruthy()
})
