import { describe, it, expect } from 'vitest'
import dictionary from './dictionary.json'
import { buildLine } from '../engine/ChessEngine.js'

describe('dictionary.json', () => {
  it('has thousands of entries', () => {
    expect(dictionary.length).toBeGreaterThan(3000)
  })
  it('every entry has id, eco, name, category and non-empty moves', () => {
    for (const e of dictionary) {
      expect(typeof e.id).toBe('string')
      expect(e.id.startsWith('dict-')).toBe(true)
      expect(typeof e.eco).toBe('string')
      expect(typeof e.name).toBe('string')
      expect(typeof e.category).toBe('string')
      expect(Array.isArray(e.moves) && e.moves.length > 0).toBe(true)
    }
  })
  it('ids are unique', () => {
    const ids = dictionary.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('a sample of lines are legal SAN sequences', () => {
    for (const e of dictionary.slice(0, 200)) {
      expect(() => buildLine(e.moves)).not.toThrow()
    }
  })
  it('contains a known Sicilian Najdorf entry with a japanese name', () => {
    const najdorf = dictionary.find((e) => e.name === 'Sicilian Defense: Najdorf Variation')
    expect(najdorf).toBeTruthy()
    expect(najdorf.nameJa).toContain('シシリアン・ディフェンス')
  })
})
