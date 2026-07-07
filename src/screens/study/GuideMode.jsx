import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveLine, resolveComments } from '../../data/openingModel.js'
import { buildLine } from '../../engine/ChessEngine.js'
import BoardView from '../../components/BoardView.jsx'

export default function GuideMode({ opening, onPlayFromHere }) {
  const [variationId, setVariationId] = useState(undefined)
  const [ply, setPly] = useState(0)
  const [orientation, setOrientation] = useState('white')
  const [playing, setPlaying] = useState(false)

  const steps = useMemo(() => buildLine(resolveLine(opening, variationId)), [opening, variationId])
  const comments = useMemo(() => resolveComments(opening, variationId), [opening, variationId])
  const atEnd = ply >= steps.length - 1
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!playing) return
    if (atEnd) { setPlaying(false); return }
    intervalRef.current = setInterval(() => setPly((p) => Math.min(p + 1, steps.length - 1)), 900)
    return () => clearInterval(intervalRef.current)
  }, [playing, atEnd, steps.length])

  const current = steps[ply] ?? steps[0]
  const lastMove = current.from ? { from: current.from, to: current.to } : null
  const commentText = comments[ply] ?? (ply === 0 ? opening.summary : '')

  function selectVariation(id) { setVariationId(id); setPly(0); setPlaying(false) }

  return (
    <div>
      <div className="variation-chips">
        <button data-testid="var-trunk" onClick={() => selectVariation(undefined)} aria-pressed={!variationId}>幹</button>
        {opening.variations.map((v) => (
          <button key={v.id} data-testid={`var-${v.id}`} onClick={() => selectVariation(v.id)} aria-pressed={variationId === v.id}>{v.name}</button>
        ))}
      </div>

      <p style={{ fontSize: 13, color: '#666', margin: '8px 0 2px' }}>{ply} / {steps.length - 1} 手目</p>
      <p data-testid="comment" style={{ minHeight: '3.5em', margin: '0 0 8px', lineHeight: 1.5 }}>{commentText}</p>

      <BoardView fen={current.fen} orientation={orientation} lastMove={lastMove} />

      <div className="study-controls">
        <button data-testid="prev" onClick={() => setPly((p) => Math.max(p - 1, 0))}>◀</button>
        <button data-testid="autoplay" onClick={() => setPlaying((v) => !v)}>{playing ? '⏸' : '▶自動'}</button>
        <button data-testid="next" onClick={() => setPly((p) => Math.min(p + 1, steps.length - 1))}>▶</button>
        <button data-testid="flip" onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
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
