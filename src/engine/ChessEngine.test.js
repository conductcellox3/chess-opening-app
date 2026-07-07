import { describe, it, expect } from 'vitest'
import { START_FEN, buildLine, isLegalSan, moveToSan, applyMove } from './ChessEngine.js'

describe('buildLine', () => {
  it('returns start position as index 0 with null move', () => {
    const steps = buildLine(['e4', 'e5'])
    expect(steps).toHaveLength(3)
    expect(steps[0].fen).toBe(START_FEN)
    expect(steps[0].san).toBeNull()
    expect(steps[0].from).toBeNull()
  })

  it('records fen, san, from and to for each move', () => {
    const steps = buildLine(['e4'])
    expect(steps[1].san).toBe('e4')
    expect(steps[1].from).toBe('e2')
    expect(steps[1].to).toBe('e4')
    expect(steps[1].fen).toContain('rnbqkbnr/pppppppp')
  })

  it('throws on an illegal move', () => {
    expect(() => buildLine(['e5'])).toThrow()
  })
})

describe('isLegalSan', () => {
  it('returns true for a legal move', () => {
    expect(isLegalSan(START_FEN, 'e4')).toBe(true)
  })
  it('returns false for an illegal move', () => {
    expect(isLegalSan(START_FEN, 'e5')).toBe(false)
  })
})

describe('applyMove', () => {
  it('returns san and resulting fen for a legal move', () => {
    const r = applyMove(START_FEN, 'e2', 'e4')
    expect(r.san).toBe('e4')
    expect(r.fen).toContain(' b ') // 適用後は黒番
  })
  it('returns null for an illegal move', () => {
    expect(applyMove(START_FEN, 'e2', 'e5')).toBeNull()
  })
})

describe('moveToSan', () => {
  it('returns SAN for a legal move from the start', () => {
    expect(moveToSan(START_FEN, 'e2', 'e4')).toBe('e4')
    expect(moveToSan(START_FEN, 'g1', 'f3')).toBe('Nf3')
  })
  it('returns null for an illegal move', () => {
    expect(moveToSan(START_FEN, 'e2', 'e5')).toBeNull()
  })
})
