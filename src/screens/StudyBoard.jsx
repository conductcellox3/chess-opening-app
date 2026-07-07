import { useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import { detailUrl } from '../data/detailUrl.js'
import FavoriteButton from '../components/FavoriteButton.jsx'
import GuideMode from './study/GuideMode.jsx'
import ExploreMode from './study/ExploreMode.jsx'
import NextMoveQuiz from '../quiz/NextMoveQuiz.jsx'
import PlayVsEngine from './PlayVsEngine.jsx'
import { buildQuizSession } from '../quiz/QuizEngine.js'
import { createEngine } from '../engine/createEngine.js'
import { getDifficulty, setDifficulty } from '../data/UserData.js'

const MODES = [
  { id: 'guide', label: '📖 ガイド' },
  { id: 'quiz', label: '✍️ 一手クイズ' },
  { id: 'explore', label: '🔍 探索' },
]

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)
  const [mode, setMode] = useState('guide')
  const [play, setPlay] = useState(null) // { id, fen, engine }
  const playIdRef = useRef(0)

  const quizQuestions = useMemo(
    () => (opening ? buildQuizSession({ type: 'next-move', openings: [opening], count: 5 }) : []),
    [openingId, opening]
  )

  if (!opening) {
    return <p style={{ padding: 16 }}>オープニングが見つかりません</p>
  }

  function startPlay(fen) {
    playIdRef.current += 1
    setPlay({ id: playIdRef.current, fen, engine: createEngine() })
    setMode('play')
  }

  return (
    <div style={{ padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <h2 style={{ margin: '4px 0' }}>{opening.name}</h2>
        <FavoriteButton id={opening.id} />
      </div>
      <a
        data-testid="detail-link"
        href={detailUrl(opening)}
        target="_blank"
        rel="noopener noreferrer"
        style={{ fontSize: 13, color: '#1769c4' }}
      >
        🔎 もっと詳しく（外部）
      </a>
      {mode !== 'play' && (
        <div className="mode-tabs">
          {MODES.map((m) => (
            <button key={m.id} data-testid={`mode-${m.id}`}
              onClick={() => setMode(m.id)} aria-pressed={mode === m.id}>{m.label}</button>
          ))}
        </div>
      )}
      {mode === 'guide' && <GuideMode key={openingId} opening={opening} onPlayFromHere={startPlay} />}
      {mode === 'quiz' && (
        <NextMoveQuiz
          key={openingId}
          questions={quizQuestions}
          onFinish={() => setMode('guide')}
        />
      )}
      {mode === 'explore' && <ExploreMode key={openingId} opening={opening} onPlayFromHere={startPlay} />}
      {mode === 'play' && play && (
        <PlayVsEngine key={play.id} initialFen={play.fen} engine={play.engine}
          initialDifficulty={getDifficulty()} onDifficultyChange={setDifficulty}
          onExit={() => setMode('guide')} />
      )}
    </div>
  )
}
