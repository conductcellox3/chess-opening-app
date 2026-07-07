import { describe, it, expect } from 'vitest'
import { loadOpenings, getOpeningById, getFeaturedOpenings } from './OpeningStore.js'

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
