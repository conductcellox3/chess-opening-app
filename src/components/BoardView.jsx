import { Chessboard } from 'react-chessboard'

const HIGHLIGHT = { background: 'rgba(255, 213, 79, 0.5)' }

/**
 * 盤表示ラッパー。interactive のときだけドラッグを受け付け onMove を呼ぶ。
 * @param {{fen:string, orientation?:'white'|'black', lastMove?:{from:string,to:string}|null,
 *          interactive?:boolean, onMove?:(from:string,to:string)=>void}} props
 */
export default function BoardView({
  fen, orientation = 'white', lastMove = null, interactive = false, onMove,
}) {
  const squareStyles = lastMove
    ? { [lastMove.from]: HIGHLIGHT, [lastMove.to]: HIGHLIGHT }
    : {}
  function handleDrop(from, to) {
    if (interactive && onMove) onMove(from, to)
    return false // 表示は fen prop 制御。正誤/更新は呼び出し側が担当
  }
  return (
    <div data-testid="board" data-fen={fen} data-interactive={String(interactive)}>
      <Chessboard
        position={fen}
        boardOrientation={orientation}
        arePiecesDraggable={interactive}
        onPieceDrop={handleDrop}
        customSquareStyles={squareStyles}
      />
    </div>
  )
}
