import { describe, test, expect } from 'vitest'
import { pickRoundItems, makeChoiceQuestion, seededRng, type Item } from '../../src/core/questions'
import { NEW_ITEM, recordAnswer, type ItemProgress } from '../../src/core/mastery'

const now = Date.UTC(2026, 0, 1)
const mk = (i: number, group = 'A', name = `Name${i}`): Item => ({ id: `i${i}`, group, name })
const key = (id: string) => `t/m/${id}`

function mastered(): ItemProgress {
  let p = NEW_ITEM
  for (let i = 0; i < 6; i++) p = recordAnswer(p, true, now)
  return p
}

describe('pickRoundItems', () => {
  test('returns n distinct items', () => {
    const items = Array.from({ length: 30 }, (_, i) => mk(i))
    const got = pickRoundItems(items, {}, key, 10, now, seededRng(1))
    expect(got).toHaveLength(10)
    expect(new Set(got.map((g) => g.id)).size).toBe(10)
  })

  test('returns all items when fewer than n', () => {
    const items = [mk(1), mk(2), mk(3)]
    expect(pickRoundItems(items, {}, key, 10, now, seededRng(1))).toHaveLength(3)
  })

  test('weak items come before mastered ones', () => {
    const items = Array.from({ length: 20 }, (_, i) => mk(i))
    const progress: Record<string, ItemProgress> = {}
    for (let i = 0; i < 10; i++) progress[key(`i${i}`)] = mastered()
    const got = pickRoundItems(items, progress, key, 10, now, seededRng(2))
    expect(got.map((g) => g.id).sort()).toEqual(items.slice(10).map((i) => i.id).sort())
  })
})

describe('makeChoiceQuestion', () => {
  test('4 distinct options including the answer at answerIndex', () => {
    const pool = Array.from({ length: 10 }, (_, i) => mk(i))
    const q = makeChoiceQuestion(pool[3], pool, 'id', 'name', seededRng(3))
    expect(q.options).toHaveLength(4)
    expect(new Set(q.options).size).toBe(4)
    expect(q.options[q.answerIndex]).toBe('Name3')
    expect(q.itemId).toBe('i3')
  })

  test('prefers distractors from the same group', () => {
    const pool = [...Array.from({ length: 5 }, (_, i) => mk(i, 'A')), ...Array.from({ length: 5 }, (_, i) => mk(i + 5, 'B'))]
    const q = makeChoiceQuestion(pool[0], pool, 'id', 'name', seededRng(4))
    const groupOf = (n: string) => pool.find((p) => p.name === n)!.group
    expect(q.options.every((o) => groupOf(o) === 'A')).toBe(true)
  })

  test('small group fills from other groups, still 4 distinct', () => {
    const pool = [mk(0, 'A'), mk(1, 'A'), mk(2, 'B'), mk(3, 'B'), mk(4, 'C')]
    const q = makeChoiceQuestion(pool[0], pool, 'id', 'name', seededRng(5))
    expect(new Set(q.options).size).toBe(4)
    expect(q.options).toContain('Name1')
  })

  test('items sharing answer text never produce duplicate options', () => {
    const pool = [mk(0, 'A', 'Same'), mk(1, 'A', 'Same'), mk(2, 'A'), mk(3, 'A'), mk(4, 'A'), mk(5, 'A')]
    for (let s = 0; s < 20; s++) {
      const q = makeChoiceQuestion(pool[0], pool, 'id', 'name', seededRng(s))
      expect(new Set(q.options).size).toBe(4)
    }
  })

  test('pool too small gives as many distinct options as exist', () => {
    const pool = [mk(0), mk(1)]
    const q = makeChoiceQuestion(pool[0], pool, 'id', 'name', seededRng(6))
    expect(q.options.sort()).toEqual(['Name0', 'Name1'])
  })
})
