import { useEffect, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { legalTargets, clickToMove } from './boardInteraction.js'

const HIGHLIGHT = { background: 'rgba(255, 213, 79, 0.5)' } // 直前手
const SELECTED = { background: 'rgba(255, 213, 79, 0.8)' } // 選択中の駒
// 空マスの行き先は中央のドット、取れるマスはリングで示す
const DOT = { background: 'radial-gradient(circle, rgba(0,0,0,0.28) 22%, transparent 24%)' }
const RING = { background: 'radial-gradient(circle, transparent 58%, rgba(0,0,0,0.30) 60%)' }

/**
 * 盤表示ラッパー。interactive のときドラッグとタップ移動の両方を受け付け onMove を呼ぶ。
 * タップ移動: 駒をタップ→選択（合法手をハイライト）→行き先をタップ→onMove。
 * @param {{fen:string, orientation?:'white'|'black', lastMove?:{from:string,to:string}|null,
 *          interactive?:boolean, onMove?:(from:string,to:string)=>void}} props
 */
export default function BoardView({
  fen, orientation = 'white', lastMove = null, interactive = false, onMove,
}) {
  const [selected, setSelected] = useState(null)

  // 局面が変わったら選択を解除
  useEffect(() => {
    setSelected(null)
  }, [fen])

  function emitMove(from, to) {
    if (interactive && onMove) onMove(from, to)
  }

  function handleDrop(from, to) {
    emitMove(from, to)
    setSelected(null)
    return false // 表示は fen prop 制御。正誤/更新は呼び出し側が担当
  }

  function handleSquareClick(square) {
    if (!interactive) return
    const res = clickToMove(fen, selected, square)
    if (res.move) {
      emitMove(res.move.from, res.move.to)
      setSelected(null)
    } else {
      setSelected(res.selected)
    }
  }

  const squareStyles = {}
  if (lastMove) {
    squareStyles[lastMove.from] = HIGHLIGHT
    squareStyles[lastMove.to] = HIGHLIGHT
  }
  if (interactive && selected) {
    squareStyles[selected] = SELECTED
    for (const t of legalTargets(fen, selected)) {
      squareStyles[t.to] = t.capture ? RING : DOT
    }
  }

  return (
    <div
      data-testid="board"
      data-fen={fen}
      data-interactive={String(interactive)}
      data-selected={selected ?? ''}
    >
      <Chessboard
        position={fen}
        boardOrientation={orientation}
        arePiecesDraggable={interactive}
        onPieceDrop={handleDrop}
        onSquareClick={handleSquareClick}
        customSquareStyles={squareStyles}
      />
    </div>
  )
}
