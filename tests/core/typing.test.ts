import { describe, test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { exact, judge, type Named } from '../../src/core/typing'

const all: Named[] = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8'))
const c = (name: string) => all.find((x) => x.name === name)!
const kind = (typed: string, target: string) => judge(typed, c(target), all).kind

describe('accepted as you type', () => {
  test.each([
    ['south africa', 'South Africa'], ['  Peru ', 'Peru'], ["cote d'ivoire", "Côte d'Ivoire"], ['ivory coast', "Côte d'Ivoire"], ['USA', 'United States'], ['uk', 'United Kingdom'],
    ['the gambia', 'Gambia'], ['sao tome and principe', 'São Tomé and Príncipe'], ['St Lucia', 'Saint Lucia'], ['trinidad & tobago', 'Trinidad and Tobago'], ['Guinea Bissau', 'Guinea-Bissau'], ['timor leste', 'Timor-Leste'],
  ])('%s is %s', (typed, target) => expect(exact(typed, c(target))).toBe(true))
  test('every country is accepted by its own name', () => { for (const x of all) expect(exact(x.name, x), x.name).toBe(true) })
  test('half a name is not enough', () => {
    expect(exact('Niger', c('Nigeria'))).toBe(false)
    expect(exact('Guinea', c('Guinea-Bissau'))).toBe(false)
    expect(exact('', c('Peru'))).toBe(false)
  })
})

describe('checked when you press enter', () => {
  test.each([['Kyrgystan', 'Kyrgyzstan'], ['Phillipines', 'Philippines'], ['Lichtenstein', 'Liechtenstein'], ['Azerbijan', 'Azerbaijan'], ['Columbia', 'Colombia'], ['Mauritania', 'Mauritania'], ['Zimbawbe', 'Zimbabwe']])('small slip: %s for %s', (typed, target) => expect(['right', 'typo']).toContain(kind(typed, target)))
  test.each([['Niger', 'Nigeria'], ['Slovenia', 'Slovakia'], ['Iran', 'Iraq'], ['Austria', 'Australia'], ['Mauritius', 'Mauritania'], ['Dominica', 'Dominican Republic'], ['Gambia', 'Zambia'], ['Congo', 'DR Congo'], ['North Korea', 'South Korea'], ['Slovenai', 'Slovakia']])('%s is a different country, not a slip for %s', (typed, target) => expect(kind(typed, target)).toBe('other'))
  test('says which country you typed', () => expect(judge('romania', c('Chad'), all)).toMatchObject({ kind: 'other', other: { name: 'Romania' } }))
  test('nonsense is not counted against you', () => { for (const x of ['asdf', 'xx', 'Wakanda', 'Irn']) expect(kind(x, 'Peru'), x).toBe('unknown') })
  test('Monaco for Indonesia asks again, since the flags match', () => expect(kind('Monaco', 'Indonesia')).toBe('twin'))
})
