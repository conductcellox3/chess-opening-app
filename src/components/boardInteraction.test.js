import { describe, it, expect } from 'vitest'
import { legalTargets, clickToMove } from './boardInteraction.js'
import { START_FEN } from '../engine/ChessEngine.js'

describe('legalTargets', () => {
  it('returns destination squares for a movable piece', () => {
    const tos = legalTargets(START_FEN, 'e2').map((t) => t.to)
    expect(tos).toContain('e3')
    expect(tos).toContain('e4')
  })
  it('flags captures', () => {
    // 白: exd5 が取れる局面
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'
    const d5 = legalTargets(fen, 'e4').find((t) => t.to === 'd5')
    expect(d5.capture).toBe(true)
  })
  it('returns empty for an empty square', () => {
    expect(legalTargets(START_FEN, 'e4')).toEqual([])
  })
  it('returns empty for the side not to move', () => {
    expect(legalTargets(START_FEN, 'e7')).toEqual([]) // 黒だが白番
  })
})

describe('clickToMove', () => {
  it('selects a movable piece on first click', () => {
    expect(clickToMove(START_FEN, null, 'e2')).toEqual({ selected: 'e2', move: null })
  })
  it('emits a move when clicking a legal target after selecting', () => {
    expect(clickToMove(START_FEN, 'e2', 'e4')).toEqual({
      selected: null,
      move: { from: 'e2', to: 'e4' },
    })
  })
  it('reselects when clicking another movable own piece', () => {
    expect(clickToMove(START_FEN, 'e2', 'd2')).toEqual({ selected: 'd2', move: null })
  })
  it('deselects when clicking an illegal empty square', () => {
    expect(clickToMove(START_FEN, 'e2', 'a5')).toEqual({ selected: null, move: null })
  })
  it('does nothing when first-clicking an empty square', () => {
    expect(clickToMove(START_FEN, null, 'e5')).toEqual({ selected: null, move: null })
  })
})
