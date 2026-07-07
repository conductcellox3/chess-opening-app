import { Chess } from 'chess.js'

export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

/**
 * SAN 手順を順に適用し、各局面の情報を返す。
 * @param {string[]} sanMoves
 * @returns {{fen:string, san:string|null, from:string|null, to:string|null}[]}
 */
export function buildLine(sanMoves) {
  const game = new Chess()
  const steps = [{ fen: game.fen(), san: null, from: null, to: null }]
  for (const san of sanMoves) {
    const move = game.move(san) // 不正手なら例外
    steps.push({ fen: game.fen(), san: move.san, from: move.from, to: move.to })
  }
  return steps
}

/**
 * 指定局面でその SAN 手が合法か。
 * @param {string} fen
 * @param {string} san
 * @returns {boolean}
 */
export function isLegalSan(fen, san) {
  const game = new Chess(fen)
  try {
    game.move(san)
    return true
  } catch {
    return false
  }
}
