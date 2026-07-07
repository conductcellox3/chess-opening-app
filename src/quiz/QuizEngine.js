import { enumerateLines } from '../data/openingModel.js'
import { buildLine } from '../engine/ChessEngine.js'

/** 1..lineLength の整数を rng で選ぶ */
export function pickPly(lineLength, rng = Math.random) {
  return Math.min(lineLength, Math.floor(rng() * lineLength) + 1)
}

function lineFor(opening, variationId) {
  const entry = enumerateLines(opening).find((e) => e.variationId === (variationId ?? null))
  return entry.line
}

/**
 * 次の一手クイズを1問生成。
 * @param {object} opening @param {string|null} variationId @param {number} ply 1-based
 */
export function generateNextMove(opening, variationId, ply) {
  const line = lineFor(opening, variationId)
  const steps = buildLine(line)            // index0=初期局面
  const before = steps[ply - 1]
  const answer = steps[ply]
  const sideToMove = before.fen.includes(' w ') ? 'white' : 'black'
  return {
    type: 'next-move',
    openingId: opening.id,
    variationId: variationId ?? null,
    prompt: '次の一手を指してください',
    payload: {
      fen: before.fen,
      answerFrom: answer.from,
      answerTo: answer.to,
      answerSan: answer.san,
      sideToMove,
    },
  }
}
