import { describe, test, expect } from 'vitest'
import { makeChoiceQuestion, seededRng, type Item } from '../../src/core/questions'

const mk = (i: number, group = 'A', name = `Name${i}`): Item => ({ id: `i${i}`, group, name })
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

  test('lookalikes are offered first, and flags nobody can tell apart never are', () => {
    const pool = Array.from({ length: 12 }, (_, i) => mk(i, i < 6 ? 'A' : 'B'))
    for (let s = 0; s < 20; s++) {
      const q = makeChoiceQuestion(pool[0], pool, 'id', 'name', seededRng(s), ['i8', 'i9'], (id) => id === 'i1')
      expect(q.options).toEqual(expect.arrayContaining(['Name0', 'Name8', 'Name9']))
      expect(q.options).not.toContain('Name1')
      expect(new Set(q.options).size).toBe(4)
    }
  })
})
