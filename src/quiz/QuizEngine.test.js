import { describe, it, expect } from 'vitest'
import { generateNextMove, pickPly } from './QuizEngine.js'
import { normalizeCurated } from '../data/openingModel.js'

const italian = normalizeCurated({
  id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
})

describe('pickPly', () => {
  it('maps rng 0 to 1 and near-1 to lineLength', () => {
    expect(pickPly(5, () => 0)).toBe(1)
    expect(pickPly(5, () => 0.999)).toBe(5)
  })
})

describe('generateNextMove', () => {
  it('builds a next-move question for a given ply', () => {
    const q = generateNextMove(italian, null, 3) // 3手目 = Nf3
    expect(q.type).toBe('next-move')
    expect(q.answerSanEquals ?? q.payload.answerSan).toBe('Nf3')
    expect(q.payload.answerFrom).toBe('g1')
    expect(q.payload.answerTo).toBe('f3')
    expect(q.payload.sideToMove).toBe('white')
    expect(q.payload.fen).toContain(' w ') // 3手目は白番
  })
  it('reports black to move on an even ply', () => {
    const q = generateNextMove(italian, null, 2) // 2手目 = e5（黒）
    expect(q.payload.sideToMove).toBe('black')
    expect(q.payload.answerSan).toBe('e5')
  })
})
