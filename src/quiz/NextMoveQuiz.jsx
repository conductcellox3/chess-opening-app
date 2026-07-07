import { useState } from 'react'
import { moveToSan } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function NextMoveQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState(null) // null | 'correct' | 'wrong'

  const q = questions[idx]
  const { fen, answerFrom, answerTo, answerSan, sideToMove } = q.payload
  const highlight = result === 'wrong' ? { from: answerFrom, to: answerTo } : null

  function handleMove(from, to) {
    if (result) return
    const san = moveToSan(fen, from, to)
    if (san === null) return // 非合法は無反応
    if (san === answerSan) { setResult('correct'); setCorrect((c) => c + 1) }
    else setResult('wrong')
  }

  function next() {
    const total = questions.length
    if (idx + 1 >= total) {
      onFinish(correct, total)
    } else {
      setIdx((i) => i + 1)
      setResult(null)
    }
  }

  return (
    <div>
      <p style={{ margin: '8px 0' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {result === 'correct' ? '正解！' : result === 'wrong' ? `不正解（正解: ${answerSan}）` : ''}
      </p>
      <BoardView fen={fen} orientation={sideToMove} lastMove={highlight} interactive onMove={handleMove} />
      {result && (
        <div className="study-controls">
          <button data-testid="next-q" onClick={next}>次へ ▶</button>
        </div>
      )}
    </div>
  )
}
