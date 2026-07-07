import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadOpenings, getOpeningById } from '../data/OpeningStore.js'
import { getFavorites } from '../data/UserData.js'
import { buildQuizSession } from '../quiz/QuizEngine.js'
import NextMoveQuiz from '../quiz/NextMoveQuiz.jsx'
import NameQuiz from '../quiz/NameQuiz.jsx'
import ReorderQuiz from '../quiz/ReorderQuiz.jsx'

const TYPES = [
  { id: 'next-move', label: '次の一手' },
  { id: 'name', label: 'オープニング名当て' },
  { id: 'reorder', label: '手順の並べ替え' },
]

export default function QuizScreen() {
  const openings = useMemo(() => loadOpenings(), [])
  const categories = useMemo(
    () => [...new Set(openings.map((o) => o.category).filter(Boolean))],
    [openings]
  )

  const [phase, setPhase] = useState('setup')
  const [type, setType] = useState('next-move')
  const [range, setRange] = useState('all')
  const [questions, setQuestions] = useState([])
  const [score, setScore] = useState({ correct: 0, total: 0 })

  function start() {
    let inRange
    if (range === 'favorites') {
      inRange = getFavorites().map((id) => getOpeningById(id)).filter(Boolean)
    } else if (range === 'all') {
      inRange = openings
    } else {
      inRange = openings.filter((o) => o.category === range)
    }
    const qs = buildQuizSession({ type, openings: inRange, count: 8 })
    setQuestions(qs)
    setPhase('play')
  }
  function finish(correct, total) { setScore({ correct, total }); setPhase('result') }

  if (phase === 'result') {
    const pct = score.total ? Math.round((score.correct / score.total) * 100) : 0
    return (
      <div style={{ padding: 12 }}>
        <h2>結果</h2>
        <p data-testid="score" style={{ fontSize: 20 }}>{score.correct} / {score.total} 正解（{pct}%）</p>
        <div className="study-controls">
          <button data-testid="retry" onClick={() => setPhase('setup')}>もう一度</button>
          <Link to="/" style={{ alignSelf: 'center' }}>Home へ</Link>
        </div>
      </div>
    )
  }

  if (phase === 'play') {
    if (questions.length === 0) {
      return (
        <div style={{ padding: 12 }}>
          <p>この範囲では問題を作れません。</p>
          <button data-testid="retry" onClick={() => setPhase('setup')}>戻る</button>
        </div>
      )
    }
    const common = { questions, onFinish: finish }
    return (
      <div style={{ padding: 12 }}>
        {type === 'next-move' && <NextMoveQuiz {...common} />}
        {type === 'name' && <NameQuiz {...common} />}
        {type === 'reorder' && <ReorderQuiz {...common} />}
      </div>
    )
  }

  return (
    <div style={{ padding: 12 }}>
      <h2>クイズ</h2>
      <p style={{ margin: '8px 0 4px', color: '#666' }}>種類</p>
      <div className="variation-chips">
        {TYPES.map((t) => (
          <button key={t.id} data-testid={`type-${t.id}`} onClick={() => setType(t.id)} aria-pressed={type === t.id}>{t.label}</button>
        ))}
      </div>
      <p style={{ margin: '12px 0 4px', color: '#666' }}>範囲</p>
      <div className="variation-chips">
        <button data-testid="range-all" onClick={() => setRange('all')} aria-pressed={range === 'all'}>全オープニング</button>
        <button data-testid="range-favorites" onClick={() => setRange('favorites')} aria-pressed={range === 'favorites'}>お気に入り</button>
        {categories.map((c) => (
          <button key={c} data-testid={`range-${c}`} onClick={() => setRange(c)} aria-pressed={range === c}>{c}</button>
        ))}
      </div>
      <div className="study-controls" style={{ marginTop: 16 }}>
        <button data-testid="start" onClick={start}>スタート ▶</button>
      </div>
    </div>
  )
}
