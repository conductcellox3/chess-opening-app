import { Chessboard } from 'react-chessboard'

const HIGHLIGHT = { background: 'rgba(255, 213, 79, 0.5)' }

/**
 * 盤表示専用ラッパー。
 * @param {{fen:string, orientation?:'white'|'black', lastMove?:{from:string,to:string}|null}} props
 */
export default function BoardView({ fen, orientation = 'white', lastMove = null }) {
  const squareStyles = lastMove
    ? { [lastMove.from]: HIGHLIGHT, [lastMove.to]: HIGHLIGHT }
    : {}
  return (
    <div data-testid="board" data-fen={fen}>
      <Chessboard
        position={fen}
        boardOrientation={orientation}
        arePiecesDraggable={false}
        customSquareStyles={squareStyles}
      />
    </div>
  )
}
