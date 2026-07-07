import { useState } from 'react'
import { applyMove } from '../engine/ChessEngine.js'
import BoardView from '../components/BoardView.jsx'

export default function NextMoveQuiz({ questions, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [correct, setCorrect] = useState(0)
  const [result, setResult] = useState(null) // null | 'correct' | 'wrong'
  const [played, setPlayed] = useState(null) // { from, to, fen } 指した手を盤に反映
  const [missed, setMissed] = useState(false) // この問題で一度でも間違えたか

  const q = questions[idx]
  const { fen, answerSan, sideToMove } = q.payload

  function handleMove(from, to) {
    if (result) return
    const applied = applyMove(fen, from, to)
    if (applied === null) return // 非合法は無反応
    setPlayed({ from, to, fen: applied.fen }) // 指した手を盤に反映してから判定
    if (applied.san === answerSan) {
      setResult('correct')
      if (!missed) setCorrect((c) => c + 1) // 最初の一手で正解した場合のみ加点
    } else {
      setResult('wrong')
      setMissed(true)
    }
  }

  function retry() {
    // 同じ問題をやり直す（盤を問題の局面に戻す）
    setResult(null)
    setPlayed(null)
  }

  function next() {
    const total = questions.length
    if (idx + 1 >= total) {
      onFinish(correct, total)
    } else {
      setIdx((i) => i + 1)
      setResult(null)
      setPlayed(null)
      setMissed(false)
    }
  }

  // 回答後は指した手を反映した局面を表示し、その手をハイライト
  const displayFen = played ? played.fen : fen
  const highlight = played ? { from: played.from, to: played.to } : null

  return (
    <div>
      <p style={{ margin: '8px 0 2px' }}>{q.prompt}（{idx + 1}/{questions.length}）</p>
      {q.name && (
        <p data-testid="quiz-name" style={{ margin: '0 0 6px', fontWeight: 'bold' }}>
          📖 {q.name}
        </p>
      )}
      <p data-testid="feedback" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {result === 'correct'
          ? (missed ? '正解！（やり直し）' : '正解！')
          : result === 'wrong'
            ? `不正解（正解: ${answerSan}）`
            : ''}
      </p>
      <BoardView
        fen={displayFen}
        orientation={sideToMove}
        lastMove={highlight}
        interactive={!result}
        onMove={handleMove}
      />
      {result && (
        <div className="study-controls">
          {result === 'wrong' && (
            <button data-testid="retry-q" onClick={retry}>もう一度</button>
          )}
          <button data-testid="next-q" onClick={next}>次へ ▶</button>
        </div>
      )}
    </div>
  )
}
