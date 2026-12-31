import { describe, expect, it } from 'vitest'
import { search } from '../../src/core/search'
import countries from '../../public/topics/geography/countries.json'
import elements from '../../public/topics/elements/elements.json'

const all = countries as { id: string; name: string }[]
const names = (q: string, l: unknown = all) => search(l as never, q).map((x) => x.name)

describe('search', () => {
  it('puts names that start with what you typed first', () => {
    expect(names('ken')[0]).toBe('Kenya')
    expect(names('gui').slice(0, 2).every((n) => n.startsWith('Gui'))).toBe(true)
  })
  it('finds later words, accents and other names', () => {
    expect(names('africa')).toContain('South Africa')
    expect(names('cote d')).toEqual(names('ivory'))
    expect(names('holland')).toContain('Netherlands')
  })
  it('finds a country by its capital, after names', () => expect(names('nairobi')).toEqual(['Kenya']))
  it('finds an element by symbol first', () => expect(names('fe', elements)[0]).toBe('Iron'))
  it('shows nothing for nothing', () => { expect(names('  ')).toEqual([]); expect(names('zzzz')).toEqual([]) })
})
