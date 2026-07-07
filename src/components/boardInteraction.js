import { Chess } from 'chess.js'

/**
 * 指定マスの駒が動ける行き先の一覧（手番側のみ、合法手のみ）。
 * @param {string} fen
 * @param {string} square 例 'e2'
 * @returns {{to:string, capture:boolean}[]}
 */
export function legalTargets(fen, square) {
  if (!square) return []
  const game = new Chess(fen)
  let moves
  try {
    moves = game.moves({ square, verbose: true })
  } catch {
    return []
  }
  return moves.map((m) => ({
    to: m.to,
    capture: m.flags.includes('c') || m.flags.includes('e'), // 通常取り / アンパッサン
  }))
}

/**
 * タップ移動の状態遷移（純粋関数）。
 * 選択中に合法な行き先をタップ → move を返す。
 * 別の自分の駒をタップ → 選択し直し。空マス等 → 選択解除。
 * @param {string} fen
 * @param {string|null} selected 現在選択中のマス
 * @param {string} clicked タップされたマス
 * @returns {{selected:string|null, move:{from:string,to:string}|null}}
 */
export function clickToMove(fen, selected, clicked) {
  if (selected) {
    const targets = legalTargets(fen, selected)
    if (targets.some((t) => t.to === clicked)) {
      return { selected: null, move: { from: selected, to: clicked } }
    }
  }
  // 選択 / 選択し直し（動ける駒がある場合のみ）
  if (legalTargets(fen, clicked).length > 0) {
    return { selected: clicked, move: null }
  }
  return { selected: null, move: null }
}
