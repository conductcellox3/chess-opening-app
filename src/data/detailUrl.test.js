import { describe, it, expect } from 'vitest'
import { detailUrl } from './detailUrl.js'

describe('detailUrl', () => {
  it('uses refUrl when present', () => {
    expect(detailUrl({ name: 'X', refUrl: 'https://ja.wikipedia.org/wiki/X' }))
      .toBe('https://ja.wikipedia.org/wiki/X')
  })
  it('falls back to a japanese web search using the japanese name', () => {
    expect(detailUrl({ name: 'Italian Game', nameJa: 'イタリアン・ゲーム' }))
      .toBe('https://www.google.com/search?q=' + encodeURIComponent('イタリアン・ゲーム チェス 定跡'))
  })
  it('uses the english name when no japanese name', () => {
    expect(detailUrl({ name: 'Amar Opening' }))
      .toBe('https://www.google.com/search?q=' + encodeURIComponent('Amar Opening チェス 定跡'))
  })
})
