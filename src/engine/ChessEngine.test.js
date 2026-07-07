import { describe, it, expect } from 'vitest'
import { START_FEN, buildLine, isLegalSan } from './ChessEngine.js'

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
