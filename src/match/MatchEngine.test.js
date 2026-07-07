import { describe, it, expect } from 'vitest'
import { matchLine } from './MatchEngine.js'

describe('matchLine', () => {
  it('returns empty for no moves', () => {
    expect(matchLine([])).toEqual([])
  })
  it('matches openings whose line has the played moves as a prefix', () => {
    const res = matchLine(['e4', 'e5'])
    const names = res.map((r) => r.name)
    expect(names).toContain('イタリアン・ゲーム')       // 幹の前方一致
    expect(names).toContain('ジウオコ・ピアノ')         // 変化も e4 e5 で前方一致
    expect(res.every((r) => r.exact === false)).toBe(true) // まだ途中
  })
  it('flags exact when the full line is reached', () => {
    const res = matchLine(['e4', 'c5'])
    const sicilian = res.find((r) => r.name === 'シシリアン・ディフェンス')
    expect(sicilian.exact).toBe(true)  // シシリアン幹は e4 c5 で完結
  })
  it('returns empty when off book', () => {
    expect(matchLine(['a4', 'a5', 'h4'])).toEqual([])
  })
})
