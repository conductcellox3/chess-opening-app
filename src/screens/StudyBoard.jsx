import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import GuideMode from './study/GuideMode.jsx'
import ExploreMode from './study/ExploreMode.jsx'
import NextMoveQuiz from '../quiz/NextMoveQuiz.jsx'
import { buildQuizSession } from '../quiz/QuizEngine.js'

const MODES = [
  { id: 'guide', label: '📖 ガイド' },
  { id: 'quiz', label: '✍️ 一手クイズ' },
  { id: 'explore', label: '🔍 探索' },
]

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)
  const [mode, setMode] = useState('guide')

  const quizQuestions = useMemo(
    () => (opening ? buildQuizSession({ type: 'next-move', openings: [opening], count: 5 }) : []),
    [openingId, opening]
  )

  if (!opening) {
    return <p style={{ padding: 16 }}>オープニングが見つかりません</p>
  }

  return (
    <div style={{ padding: 12 }}>
      <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>
      <div className="mode-tabs">
        {MODES.map((m) => (
          <button key={m.id} data-testid={`mode-${m.id}`}
            onClick={() => setMode(m.id)} aria-pressed={mode === m.id}>{m.label}</button>
        ))}
      </div>
      {mode === 'guide' && <GuideMode key={openingId} opening={opening} />}
      {mode === 'quiz' && (
        <NextMoveQuiz
          key={openingId}
          questions={quizQuestions}
          onFinish={() => setMode('guide')}
        />
      )}
      {mode === 'explore' && <ExploreMode key={openingId} opening={opening} />}
    </div>
  )
}
