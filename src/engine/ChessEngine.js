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
 * from→to を適用し {san, fen} を返す（既定の成りはクイーン）。非合法なら null。
 * @param {string} fen @param {string} from @param {string} to @param {string} [promotion='q']
 * @returns {{san:string, fen:string}|null}
 */
export function applyMove(fen, from, to, promotion = 'q') {
  const game = new Chess(fen)
  try {
    const move = game.move({ from, to, promotion })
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

/** UCI 手を {from,to,promotion?} に分解 */
export function uciToMove(uci) {
  const move = { from: uci.slice(0, 2), to: uci.slice(2, 4) }
  if (uci.length > 4) move.promotion = uci.slice(4, 5)
  return move
}

/** 終局判定 */
export function gameStatus(fen) {
  const game = new Chess(fen)
  if (game.isCheckmate()) return { over: true, result: 'checkmate' }
  if (game.isStalemate()) return { over: true, result: 'stalemate' }
  if (game.isDraw()) return { over: true, result: 'draw' }
  return { over: false, result: null }
}
