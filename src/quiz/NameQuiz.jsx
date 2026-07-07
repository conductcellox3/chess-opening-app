import { useState } from 'react'
import { buildLine } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function NameQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [picked, setPicked] = useState(null)

  const q = questions[idx]
  const { moves, choices, answerIndex } = q.payload
  const steps = buildLine(moves)
  const fen = steps[steps.length - 1].fen
  const answered = picked !== null

  function pick(i) {
    if (answered) return
    setPicked(i)
    if (i === answerIndex) setCorrect((c) => c + 1)
  }
  function next() {
    const total = questions.length
    if (idx + 1 >= total) onFinish(correct, total)
    else { setIdx((n) => n + 1); setPicked(null) }
  }

  return (
    <div>
      <p style={{ margin: '8px 0' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {!answered ? '' : picked === answerIndex ? '正解！' : `不正解（正解: ${choices[answerIndex]}）`}
      </p>
      <BoardView fen={fen} />
      <div className="variation-chips" style={{ marginTop: 8 }}>
        {choices.map((c, i) => (
          <button key={i} data-testid={`choice-${i}`} onClick={() => pick(i)}
            aria-pressed={answered && i === answerIndex}>{c}</button>
        ))}
      </div>
      {answered && (
        <div className="study-controls"><button data-testid="next-q" onClick={next}>次へ ▶</button></div>
      )}
    </div>
  )
}
