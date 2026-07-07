import { useMemo, useState } from 'react'
import { buildLine } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function ReorderQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [placed, setPlaced] = useState(0)      // 正しく置けた手数
  const [used, setUsed] = useState([])         // 使用済みチップの index
  const [note, setNote] = useState('')

  const q = questions[idx]
  const { orderedSans, shuffledSans } = q.payload
  const cleared = placed >= orderedSans.length

  const fen = useMemo(() => {
    const steps = buildLine(orderedSans.slice(0, placed))
    return steps[steps.length - 1].fen
  }, [orderedSans, placed])

  function tap(i) {
    if (cleared || used.includes(i)) return
    if (shuffledSans[i] === orderedSans[placed]) {
      setUsed((u) => [...u, i])
      setPlaced((p) => p + 1)
      setNote((placed + 1 >= orderedSans.length) ? 'クリア！' : '')
    } else {
      setNote('違います。次の手を選んでください')
    }
  }
  function next() {
    const total = questions.length
    const gained = cleared ? 1 : 0
    if (idx + 1 >= total) onFinish(correct + gained, total)
    else {
      setCorrect((c) => c + gained)
      setIdx((n) => n + 1); setPlaced(0); setUsed([]); setNote('')
    }
  }

  return (
    <div>
      <p style={{ margin: '8px 0 2px' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      {q.name && (
        <p data-testid="reorder-name" style={{ margin: '0 0 6px', fontWeight: 'bold' }}>
          📖 {q.name}
        </p>
      )}
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>{note}</p>
      <div className="variation-chips">
        {shuffledSans.map((san, i) => (
          <button key={i} data-testid={`chip-${san}`} disabled={used.includes(i)}
            onClick={() => tap(i)}>{san}</button>
        ))}
      </div>
      <BoardView fen={fen} />
      {cleared && (
        <div className="study-controls"><button data-testid="next-q" onClick={next}>次へ ▶</button></div>
      )}
    </div>
  )
}
