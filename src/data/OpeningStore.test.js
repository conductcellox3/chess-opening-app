import { describe, it, expect } from 'vitest'
import { loadOpenings, getOpeningById, getFeaturedOpenings } from './OpeningStore.js'
import { searchDictionary, getCategories } from './OpeningStore.js'

describe('OpeningStore', () => {
  it('loads and normalizes curated openings', () => {
    const all = loadOpenings()
    expect(all.length).toBeGreaterThanOrEqual(2)
    expect(all.every((o) => o.source === 'curated')).toBe(true)
    expect(all.every((o) => Array.isArray(o.trunk))).toBe(true)
  })
  it('finds an opening by id', () => {
    expect(getOpeningById('italian-game').name).toBe('イタリアン・ゲーム')
  })
  it('returns undefined for unknown id', () => {
    expect(getOpeningById('does-not-exist')).toBeUndefined()
  })
  it('returns featured openings for Home', () => {
    expect(getFeaturedOpenings().length).toBeGreaterThanOrEqual(2)
  })
})

describe('dictionary in OpeningStore', () => {
  it('finds a dictionary opening by id (with dict- prefix)', () => {
    const najdorf = searchDictionary('Najdorf', 'all')[0]
    expect(najdorf.id.startsWith('dict-')).toBe(true)
    expect(getOpeningById(najdorf.id).source).toBe('dictionary')
  })
  it('still finds curated openings by id', () => {
    expect(getOpeningById('italian-game').source).toBe('curated')
  })
  it('searches by japanese or english name, case-insensitively', () => {
    expect(searchDictionary('sicilian', 'all').length).toBeGreaterThan(0)
    expect(searchDictionary('シシリアン', 'all').length).toBeGreaterThan(0)
  })
  it('filters by category', () => {
    const e4 = searchDictionary('', '1.e4系')
    expect(e4.length).toBeGreaterThan(0)
    expect(e4.every((o) => o.category === '1.e4系')).toBe(true)
  })
  it('returns categories in a fixed order', () => {
    const cats = getCategories()
    expect(cats[0]).toBe('1.e4系')
    expect(cats).toContain('その他')
  })
})
