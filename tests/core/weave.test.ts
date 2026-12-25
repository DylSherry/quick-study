import { describe, test, expect } from 'vitest'
import { weave, requeue, type Ask } from '../../src/core/round'
import { seededRng } from '../../src/core/questions'
import { dealer, isBest } from '../../src/core/sprint'

const asks = (n: number): Ask[] => Array.from({ length: n }, (_, i) => ({ item: { id: `c${i}`, group: 'A' }, modeId: 'flags' }))
const at = (s: Ask[], id: string, meet: boolean) => s.findIndex((a) => a.item.id === id && !!a.meet === meet)

describe('meeting new countries before being asked', () => {
  test('nothing new, nothing changes', () => { const a = asks(10); expect(weave(a, () => false, seededRng(1))).toEqual(a) })
  test.each([1, 2, 3, 5, 7, 10])('%i new: each is met once, before its question, and every question is still asked', (n) => {
    for (let s = 0; s < 30; s++) {
      const a = asks(10), isNew = (x: Ask) => Number(x.item.id.slice(1)) < n, w = weave(a, isNew, seededRng(s))
      expect(w.filter((x) => x.meet)).toHaveLength(n)
      expect(w.filter((x) => !x.meet).map((x) => x.item.id).sort()).toEqual(a.map((x) => x.item.id).sort())
      for (let i = 0; i < n; i++) expect(at(w, `c${i}`, true)).toBeLessThan(at(w, `c${i}`, false))
    }
  })
  test('never more than four cards in a row, and the last one met is not asked straight away', () => {
    for (let s = 0; s < 50; s++) {
      const w = weave(asks(10), () => true, seededRng(s))
      let row = 0
      w.forEach((x, i) => {
        row = x.meet ? row + 1 : 0
        expect(row).toBeLessThanOrEqual(4)
        if (x.meet && w[i + 1] && !w[i + 1].meet) expect(w[i + 1].item.id).not.toBe(x.item.id)
      })
    }
  })
  test('a missed new country comes back as a question, not another card', () => {
    const w = weave(asks(3), () => true, seededRng(1)), k = w.findIndex((x) => !x.meet)
    expect(requeue(w, k).filter((x) => x.retry)[0].meet).toBeUndefined()
  })
})

describe('sprint', () => {
  test('deals everything once before repeating, and never the same twice running', () => {
    const next = dealer(['a', 'b', 'c', 'd'], seededRng(3)), got = Array.from({ length: 40 }, next)
    expect(new Set(got.slice(0, 4)).size).toBe(4)
    for (let i = 1; i < got.length; i++) expect(got[i]).not.toBe(got[i - 1])
  })
  test('a best has to beat the old one, and zero is never a best', () => { expect([isBest(5, 4), isBest(4, 4), isBest(1, 0), isBest(0, 0)]).toEqual([true, false, true, false]) })
})
