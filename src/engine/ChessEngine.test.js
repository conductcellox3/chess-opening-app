import { describe, it, expect } from 'vitest'
import { START_FEN, buildLine, isLegalSan, moveToSan, applyMove, uciToMove, gameStatus } from './ChessEngine.js'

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

describe('uciToMove', () => {
  it('parses a normal move', () => {
    expect(uciToMove('e2e4')).toEqual({ from: 'e2', to: 'e4' })
  })
  it('parses a promotion move', () => {
    expect(uciToMove('e7e8q')).toEqual({ from: 'e7', to: 'e8', promotion: 'q' })
  })
})

describe('gameStatus', () => {
  it('reports not over for the start position', () => {
    expect(gameStatus(START_FEN)).toEqual({ over: false, result: null })
  })
  it('detects checkmate (fool\'s mate)', () => {
    // 1.f3 e5 2.g4 Qh4#
    const fen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3'
    expect(gameStatus(fen)).toEqual({ over: true, result: 'checkmate' })
  })
})

describe('applyMove promotion', () => {
  it('promotes to the requested piece', () => {
    // 白ポーン b7、黒キング e8 とは無関係な単純な成り局面
    const fen = '8/P7/8/8/8/8/8/k6K w - - 0 1'
    const r = applyMove(fen, 'a7', 'a8', 'q')
    expect(r.san).toBe('a8=Q+')
  })
})
