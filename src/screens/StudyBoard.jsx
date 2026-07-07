import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import { resolveLine, resolveComments } from '../data/openingModel.js'
import { buildLine } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)

  const [variationId, setVariationId] = useState(undefined)
  const [ply, setPly] = useState(0)
  const [orientation, setOrientation] = useState('white')
  const [playing, setPlaying] = useState(false)

  // React Router keeps this component mounted when only openingId changes, so
  // the previous opening's variationId/ply would be used on the first render
  // after the change — throwing (unknown variation) or indexing past a shorter
  // line. Derive effective values for THIS render, then reset real state after commit.
  const prevOpeningIdRef = useRef(openingId)
  const openingChanged = prevOpeningIdRef.current !== openingId
  const effVariationId = openingChanged ? undefined : variationId
  const effPly = openingChanged ? 0 : ply

  const steps = useMemo(() => {
    if (!opening) return []
    return buildLine(resolveLine(opening, effVariationId))
  }, [opening, effVariationId])

  const comments = useMemo(() => {
    if (!opening) return {}
    return resolveComments(opening, effVariationId)
  }, [opening, effVariationId])

  const atEnd = effPly >= steps.length - 1
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!playing) return
    if (atEnd) { setPlaying(false); return }
    intervalRef.current = setInterval(() => {
      setPly((p) => Math.min(p + 1, steps.length - 1))
    }, 900)
    return () => clearInterval(intervalRef.current)
  }, [playing, atEnd, steps.length])

  useEffect(() => {
    prevOpeningIdRef.current = openingId
    setVariationId(undefined)
    setPly(0)
    setPlaying(false)
  }, [openingId])

  if (!opening) {
    return <p style={{ padding: 16 }}>オープニングが見つかりません</p>
  }

  const current = steps[effPly] ?? steps[0]
  const lastMove = current.from ? { from: current.from, to: current.to } : null
  const commentText = comments[effPly] ?? (effPly === 0 ? opening.summary : '')

  function selectVariation(id) {
    setVariationId(id)
    setPly(0)
    setPlaying(false)
  }

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0' }}>
        <button data-testid="var-trunk"
          onClick={() => selectVariation(undefined)}
          aria-pressed={!effVariationId}>幹</button>
        {opening.variations.map((v) => (
          <button key={v.id} data-testid={`var-${v.id}`}
            onClick={() => selectVariation(v.id)}
            aria-pressed={effVariationId === v.id}>{v.name}</button>
        ))}
      </div>

      <BoardView fen={current.fen} orientation={orientation} lastMove={lastMove} />

      <div style={{ display: 'flex', gap: 8, margin: '10px 0' }}>
        <button data-testid="prev" onClick={() => setPly((p) => Math.max(p - 1, 0))}>◀</button>
        <button data-testid="autoplay" onClick={() => setPlaying((v) => !v)}>
          {playing ? '⏸' : '▶自動'}
        </button>
        <button data-testid="next"
          onClick={() => setPly((p) => Math.min(p + 1, steps.length - 1))}>▶</button>
        <button data-testid="flip"
          onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
      </div>

      <p style={{ fontSize: 13, color: '#666' }}>{effPly} / {steps.length - 1} 手目</p>
      <p data-testid="comment" style={{ minHeight: '3em' }}>{commentText}</p>
    </div>
  )
}
