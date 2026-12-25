import { test, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import data from '../../src/core/lookalikes.json'
import { lookalikes } from '../../src/core/lookalikes'
const ids: string[] = JSON.parse(readFileSync('public/topics/geography/countries.json', 'utf8')).map((c: any) => c.id)
test('every flag has at least three real lookalikes, never itself', () => {
  for (const id of ids) { const l = lookalikes(id); expect(l.length, id).toBeGreaterThanOrEqual(3); expect(l).not.toContain(id); for (const x of l) expect(ids).toContain(x) }
  expect(Object.keys(data)).toHaveLength(ids.length)
})
test('famous mix-ups are covered, identical flags are not', () => {
  expect(lookalikes('td')).toContain('ro'); expect(lookalikes('au')).toContain('nz'); expect(lookalikes('id')).not.toContain('mc')
})
