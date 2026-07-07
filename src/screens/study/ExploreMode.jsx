import { useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import { buildLine } from '../../engine/ChessEngine.js'
import { matchLine } from '../../match/MatchEngine.js'
import BoardView from '../../components/BoardView.jsx'

export default function ExploreMode({ onPlayFromHere }) {
  const [sans, setSans] = useState([])

  const steps = useMemo(() => buildLine(sans), [sans])
  const current = steps[steps.length - 1]
  const matches = useMemo(() => matchLine(sans), [sans])
  const names = [...new Set(matches.map((m) => m.name))]

  function handleMove(from, to) {
    const game = new Chess(current.fen)
    let move
    try { move = game.move({ from, to, promotion: 'q' }) } catch { return } // 非合法は無視
    setSans((prev) => [...prev, move.san])
  }

  const orientation = current.fen.includes(' w ') ? 'white' : 'black'
  const lastMove = current.from ? { from: current.from, to: current.to } : null

  return (
    <div>
      <p data-testid="match-names" style={{ minHeight: '2.5em', margin: '8px 0', lineHeight: 1.5 }}>
        {sans.length === 0
          ? '駒を動かすと一致する定跡名が出ます'
          : names.length > 0
            ? '一致: ' + names.join(' / ')
            : '定跡から外れました（該当なし）'}
      </p>
      <BoardView fen={current.fen} orientation={orientation} lastMove={lastMove} interactive onMove={handleMove} />
      <div className="study-controls">
        <button data-testid="explore-back" onClick={() => setSans((p) => p.slice(0, -1))}>◀ 1手戻す</button>
        <button data-testid="explore-reset" onClick={() => setSans([])}>最初から</button>
      </div>

      {onPlayFromHere && (
        <div style={{ margin: '8px 0' }}>
          <button data-testid="play-from-here" onClick={() => onPlayFromHere(current.fen)}>
            🤖 この局面からコンピュータと対局
          </button>
        </div>
      )}
    </div>
  )
}
