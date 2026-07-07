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

/**
 * 指定局面で from→to の手を適用し、SAN と適用後の FEN を返す（成りはクイーン固定）。
 * 非合法なら null。
 * @param {string} fen @param {string} from @param {string} to
 * @returns {{san:string, fen:string}|null}
 */
export function applyMove(fen, from, to) {
  const game = new Chess(fen)
  try {
    const move = game.move({ from, to, promotion: 'q' })
    return { san: move.san, fen: game.fen() }
  } catch {
    return null
  }
}

/**
 * 指定局面で from→to の手を SAN で返す（成りはクイーン固定）。非合法なら null。
 * @param {string} fen @param {string} from @param {string} to
 * @returns {string|null}
 */
export function moveToSan(fen, from, to) {
  const game = new Chess(fen)
  try {
    const move = game.move({ from, to, promotion: 'q' })
    return move.san
  } catch {
    return null
  }
}
