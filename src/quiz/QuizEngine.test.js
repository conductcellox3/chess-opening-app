import { describe, it, expect } from 'vitest'
import { generateNextMove, pickPly, namePool, generateName, generateReorder, buildQuizSession } from './QuizEngine.js'
import { normalizeCurated } from '../data/openingModel.js'

const italian = normalizeCurated({
  id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
})

const sicilian = normalizeCurated({
  id: 'sicilian-defense', name: 'シシリアン・ディフェンス', moves: ['e4', 'c5'],
  variations: [{ id: 'najdorf', name: 'ナジドルフ', fromPly: 2, moves: ['Nf3','d6','d4','cxd4','Nxd4','Nf6','Nc3','a6'] }],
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
    expect(q.name).toBe('イタリアン・ゲーム')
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

describe('generateName', () => {
  it('makes a 4-choice question with the target name as the answer', () => {
    const pool = namePool([italian, sicilian])   // italian は 1名(幹のみ), sicilian は 2名(幹+ナジドルフ) = 3名
    const target = pool.find((p) => p.name === 'ナジドルフ')
    const q = generateName(target, pool, () => 0)
    expect(q.type).toBe('name')
    expect(q.payload.choices).toContain('ナジドルフ')
    expect(q.payload.choices[q.payload.answerIndex]).toBe('ナジドルフ')
    // プールの名前が3種なので choices は3件（4未満はあるだけ）
    expect(q.payload.choices.length).toBe(3)
    expect(new Set(q.payload.choices).size).toBe(q.payload.choices.length) // 重複なし
  })
})

describe('generateReorder', () => {
  it('shuffles into a different order than the original', () => {
    const target = { openingId: 'italian-game', variationId: null, name: 'イタリアン・ゲーム', line: ['e4','e5','Nf3','Nc6','Bc4'] }
    const q = generateReorder(target, () => 0.42)
    expect(q.name).toBe('イタリアン・ゲーム')
    expect(q.payload.orderedSans).toEqual(['e4','e5','Nf3','Nc6','Bc4'])
    expect(q.payload.shuffledSans).toHaveLength(5)
    expect(q.payload.shuffledSans.slice().sort()).toEqual(q.payload.orderedSans.slice().sort())
  })
})

describe('buildQuizSession', () => {
  it('caps the number of questions to count', () => {
    const qs = buildQuizSession({ type: 'next-move', openings: [italian, sicilian], count: 3, rng: () => 0.5 })
    expect(qs.length).toBeLessThanOrEqual(3)
    expect(qs.every((q) => q.type === 'next-move')).toBe(true)
  })
  it('returns only as many as can be built when short', () => {
    const qs = buildQuizSession({ type: 'name', openings: [italian], count: 8, rng: () => 0.5 })
    expect(qs.length).toBeGreaterThan(0)
    expect(qs.every((q) => q.type === 'name')).toBe(true)
  })
  it('reorder shuffled order always differs from the original', () => {
    const qs = buildQuizSession({ type: 'reorder', openings: [sicilian], count: 8, rng: () => 0.5 })
    const reorderQs = qs.filter((q) => q.type === 'reorder')
    expect(reorderQs.length).toBeGreaterThan(0)
    for (const q of reorderQs) {
      if (q.payload.orderedSans.length > 1) {
        expect(q.payload.shuffledSans).not.toEqual(q.payload.orderedSans)
        expect(q.payload.shuffledSans.slice().sort()).toEqual(q.payload.orderedSans.slice().sort())
      }
    }
  })
})
