import { describe, it, expect } from 'vitest'
import { normalizeCurated, resolveLine, resolveComments, enumerateLines } from './openingModel.js'

const raw = {
  id: 'italian-game',
  name: 'イタリアン・ゲーム',
  eco: 'C50-C54',
  category: '1.e4 e5 (オープンゲーム)',
  summary: 'テスト用',
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
  comments: { 5: 'ビショップを c4 へ' },
  variations: [
    { id: 'giuoco-piano', name: 'ジウオコ・ピアノ', fromPly: 5,
      moves: ['Bc5', 'c3', 'Nf6'], comments: { 1: '静かな展開' } },
  ],
}

describe('normalizeCurated', () => {
  it('copies moves into trunk and tags source', () => {
    const o = normalizeCurated(raw)
    expect(o.trunk).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])
    expect(o.source).toBe('curated')
  })
  it('defaults variations to empty array', () => {
    const o = normalizeCurated({ id: 'x', name: 'x', moves: ['e4'] })
    expect(o.variations).toEqual([])
  })
})

describe('resolveLine', () => {
  it('returns trunk when no variation given', () => {
    expect(resolveLine(normalizeCurated(raw))).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'])
  })
  it('splices variation moves at fromPly', () => {
    expect(resolveLine(normalizeCurated(raw), 'giuoco-piano'))
      .toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6'])
  })
  it('throws on unknown variation id', () => {
    expect(() => resolveLine(normalizeCurated(raw), 'nope')).toThrow()
  })
})

describe('enumerateLines', () => {
  it('lists the trunk and each variation with names and full lines', () => {
    const raw2 = {
      id: 'x', name: '幹の名', moves: ['e4', 'e5'],
      variations: [{ id: 'v1', name: 'V1', fromPly: 2, moves: ['Nf3'] }],
    }
    const lines = enumerateLines(normalizeCurated(raw2))
    expect(lines[0]).toEqual({ openingId: 'x', variationId: null, name: '幹の名', line: ['e4', 'e5'] })
    expect(lines[1]).toEqual({ openingId: 'x', variationId: 'v1', name: 'V1', line: ['e4', 'e5', 'Nf3'] })
  })
})

describe('resolveComments', () => {
  it('maps variation comments to absolute plies', () => {
    const c = resolveComments(normalizeCurated(raw), 'giuoco-piano')
    expect(c[5]).toBe('ビショップを c4 へ')  // 幹
    expect(c[6]).toBe('静かな展開')          // fromPly(5) + 相対1
  })
})

import { CURATED_OPENINGS } from '../curated/index.js'
import { buildLine } from '../engine/ChessEngine.js'

describe('curated data is legal', () => {
  for (const raw of CURATED_OPENINGS) {
    const opening = normalizeCurated(raw)
    it(`${opening.id}: trunk is legal`, () => {
      expect(() => buildLine(opening.trunk)).not.toThrow()
    })
    for (const v of opening.variations) {
      it(`${opening.id}/${v.id}: variation line is legal`, () => {
        expect(() => buildLine(resolveLine(opening, v.id))).not.toThrow()
      })
    }
  }
})
