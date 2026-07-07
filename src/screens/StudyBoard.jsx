import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { getOpeningById } from '../data/OpeningStore.js'
import GuideMode from './study/GuideMode.jsx'

const MODES = [
  { id: 'guide', label: '📖 ガイド' },
  { id: 'quiz', label: '✍️ 一手クイズ' },
  { id: 'explore', label: '🔍 探索' },
]

export default function StudyBoard() {
  const { openingId } = useParams()
  const opening = getOpeningById(openingId)
  const [mode, setMode] = useState('guide')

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
      {mode === 'quiz' && <p data-testid="mode-quiz-body">（一手クイズは準備中）</p>}
      {mode === 'explore' && <p data-testid="mode-explore-body">（探索は準備中）</p>}
    </div>
  )
}
