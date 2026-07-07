import { describe, it, expect } from 'vitest'
import { pgnToSans, categoryOf, slugify, buildEntry } from './dictionaryBuild.js'
import { JA_OPENINGS } from './ja-openings.js'

describe('pgnToSans', () => {
  it('strips move numbers and returns SAN list', () => {
    expect(pgnToSans('1. e4 c5 2. Nf3 d6')).toEqual(['e4', 'c5', 'Nf3', 'd6'])
  })
  it('handles black-only continuation dots', () => {
    expect(pgnToSans('1. e4 e5 2... Nc6')).toEqual(['e4', 'e5', 'Nc6'])
  })
})

describe('categoryOf', () => {
  it('classifies by first move', () => {
    expect(categoryOf(['e4', 'c5'])).toBe('1.e4系')
    expect(categoryOf(['d4', 'd5'])).toBe('1.d4系')
    expect(categoryOf(['c4'])).toBe('1.c4系')
    expect(categoryOf(['Nf3'])).toBe('1.Nf3系')
    expect(categoryOf(['b3'])).toBe('その他')
    expect(categoryOf([])).toBe('その他')
  })
})

describe('slugify', () => {
  it('lowercases and dashes non-alphanumerics', () => {
    expect(slugify("Sicilian Defense: Najdorf, English Attack")).toBe('sicilian-defense-najdorf-english-attack')
  })
})

describe('buildEntry', () => {
  it('builds a dictionary entry with japanese name for a known family', () => {
    const e = buildEntry('B90', 'Sicilian Defense: Najdorf Variation', ['e4', 'c5', 'Nf3'], JA_OPENINGS)
    expect(e.id).toBe('dict-b90-sicilian-defense-najdorf-variation')
    expect(e.eco).toBe('B90')
    expect(e.name).toBe('Sicilian Defense: Najdorf Variation')
    expect(e.nameJa).toBe('シシリアン・ディフェンス：Najdorf Variation')
    expect(e.category).toBe('1.e4系')
    expect(e.moves).toEqual(['e4', 'c5', 'Nf3'])
  })
  it('omits nameJa for an unknown family', () => {
    const e = buildEntry('A00', 'Amar Opening', ['Nh3'], JA_OPENINGS)
    expect(e.nameJa).toBeUndefined()
  })
})

describe('JA_OPENINGS', () => {
  it('maps the major families', () => {
    expect(JA_OPENINGS['Sicilian Defense'].ja).toBe('シシリアン・ディフェンス')
    expect(JA_OPENINGS['French Defense'].ja).toBe('フレンチ・ディフェンス')
    expect(Object.keys(JA_OPENINGS).length).toBeGreaterThanOrEqual(30)
  })
})
