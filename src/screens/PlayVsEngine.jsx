import { useEffect, useState } from 'react'
import { applyMove, uciToMove, gameStatus } from '../engine/ChessEngine.js'
import { DIFFICULTIES } from '../engine/EngineService.js'
import BoardView from '../components/BoardView.jsx'

const RESULT_LABEL = { checkmate: '詰み', stalemate: 'ステイルメイト', draw: '引き分け' }

export default function PlayVsEngine({ initialFen, engine, onExit, initialDifficulty = 'medium' }) {
  const [history, setHistory] = useState([initialFen])
  const [index, setIndex] = useState(0)
  const [thinking, setThinking] = useState(false)
  const [orientation, setOrientation] = useState(initialFen.includes(' w ') ? 'white' : 'black')
  const [difficulty, setDifficulty] = useState(initialDifficulty)

  useEffect(() => {
    let alive = true
    engine.init().then(() => {
      if (alive) engine.setSkill(DIFFICULTIES[difficulty].skill)
    })
    return () => { alive = false; engine.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fen = history[index]
  const status = gameStatus(fen)
  const yourTurn = orientation === (fen.includes(' w ') ? 'white' : 'black')
  const canMove = !thinking && !status.over && yourTurn && index === history.length - 1

  async function handleMove(from, to) {
    if (thinking || status.over) return
    const applied = applyMove(fen, from, to)
    if (!applied) return
    // 過去局面からの手なら先を切り捨てて分岐
    const base = history.slice(0, index + 1)
    const next = [...base, applied.fen]
    setHistory(next)
    setIndex(next.length - 1)
    if (gameStatus(applied.fen).over) return
    // エンジン応手
    setThinking(true)
    const uci = await engine.bestMove(applied.fen, { movetime: DIFFICULTIES[difficulty].movetime })
    const m = uciToMove(uci)
    const eng = applyMove(applied.fen, m.from, m.to, m.promotion)
    setThinking(false)
    if (eng) {
      setHistory((h) => [...h, eng.fen])
      setIndex((i) => i + 1)
    }
  }

  function changeDifficulty(key) {
    setDifficulty(key)
    engine.setSkill(DIFFICULTIES[key].skill)
  }

  const atLast = index === history.length - 1

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0' }}>
        <button data-testid="exit" onClick={onExit}>← 学習に戻る</button>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#666' }} data-testid="thinking">
          {thinking ? '考え中…' : ''}
        </span>
      </div>

      <div className="variation-chips">
        {Object.entries(DIFFICULTIES).map(([key, d]) => (
          <button key={key} data-testid={`diff-${key}`} onClick={() => changeDifficulty(key)}
            aria-pressed={difficulty === key}>{d.label}</button>
        ))}
      </div>

      <p data-testid="result" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {status.over ? `対局終了：${RESULT_LABEL[status.result] ?? ''}` : ''}
      </p>

      <BoardView fen={fen} orientation={orientation} interactive={canMove} onMove={handleMove} />

      <div className="study-controls">
        <button data-testid="back" onClick={() => setIndex((i) => Math.max(i - 1, 0))}>◀</button>
        <button data-testid="forward" onClick={() => setIndex((i) => Math.min(i + 1, history.length - 1))}>▶</button>
        <button data-testid="restart" onClick={() => { setHistory([initialFen]); setIndex(0); setThinking(false) }}>最初から</button>
        <button data-testid="flip" onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
      </div>
      {!atLast && <p style={{ fontSize: 12, color: '#888' }}>過去の局面を表示中。ここで指すと新しい変化になります。</p>}
    </div>
  )
}
