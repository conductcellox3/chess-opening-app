import { useEffect, useRef, useState } from 'react'
import { applyMove, uciToMove, gameStatus } from '../engine/ChessEngine.js'
import { DIFFICULTIES } from '../engine/EngineService.js'
import BoardView from '../components/BoardView.jsx'

const RESULT_LABEL = { checkmate: '詰み', stalemate: 'ステイルメイト', draw: '引き分け' }
const sideToMove = (fen) => (fen.includes(' w ') ? 'white' : 'black')

export default function PlayVsEngine({ initialFen, engine, onExit, onDifficultyChange, initialDifficulty = 'medium' }) {
  const yourSide = sideToMove(initialFen) // あなたの色は開始局面で固定（盤反転で変わらない）
  const [history, setHistory] = useState([initialFen])
  const [index, setIndex] = useState(0)
  const [thinking, setThinking] = useState(false)
  const [orientation, setOrientation] = useState(yourSide)
  const [difficulty, setDifficulty] = useState(initialDifficulty)
  const [engineError, setEngineError] = useState(false)
  const [ready, setReady] = useState(false)

  const mountedRef = useRef(true)
  const difficultyRef = useRef(initialDifficulty)

  useEffect(() => {
    mountedRef.current = true
    engine
      .init()
      .then(() => { if (mountedRef.current) { engine.setSkill(DIFFICULTIES[difficultyRef.current].skill); setReady(true) } })
      .catch(() => { if (mountedRef.current) setEngineError(true) })
    return () => { mountedRef.current = false; engine.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fen = history[index]
  const status = gameStatus(fen)
  const yourTurn = yourSide === sideToMove(fen)
  const atLast = index === history.length - 1
  // atLast は含めない：過去の局面（自分の手番）で指すと分岐できる必要がある
  // （下部キャプション「ここで指すと新しい変化になります」と一致）。thinking ロックで多重 bestMove は防止。
  const canMove = ready && !thinking && !status.over && yourTurn && !engineError

  async function handleMove(from, to) {
    if (!canMove) return
    setEngineError(false)
    const applied = applyMove(fen, from, to)
    if (!applied) return
    // 過去局面からの手なら先を切り捨てて分岐
    const branched = [...history.slice(0, index + 1), applied.fen]
    setHistory(branched)
    setIndex(branched.length - 1)
    if (gameStatus(applied.fen).over) return
    setThinking(true)
    let uci
    try {
      uci = await engine.bestMove(applied.fen, { movetime: DIFFICULTIES[difficulty].movetime })
    } catch {
      if (mountedRef.current) { setThinking(false); setEngineError(true) }
      return
    }
    if (!mountedRef.current) return
    setThinking(false)
    const m = uciToMove(uci)
    const eng = applyMove(applied.fen, m.from, m.to, m.promotion)
    if (eng) {
      // 応答は applied.fen（branched の末尾）に対するもの。thinking 中は他操作をロックしているので branched は不変。
      setHistory([...branched, eng.fen])
      setIndex(branched.length)
    } else if (mountedRef.current) {
      setEngineError(true)
    }
  }

  function changeDifficulty(key) {
    setDifficulty(key)
    difficultyRef.current = key
    engine.setSkill(DIFFICULTIES[key].skill)
    if (onDifficultyChange) onDifficultyChange(key)
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0' }}>
        <button data-testid="exit" onClick={onExit}>← 学習に戻る</button>
        <span style={{ marginLeft: 'auto', fontSize: 13, color: '#666' }} data-testid="thinking">
          {!ready && !engineError ? '準備中…' : thinking ? '考え中…' : ''}
        </span>
      </div>

      <div className="variation-chips">
        {Object.entries(DIFFICULTIES).map(([key, d]) => (
          <button key={key} data-testid={`diff-${key}`} onClick={() => changeDifficulty(key)}
            aria-pressed={difficulty === key} disabled={thinking}>{d.label}</button>
        ))}
      </div>

      <p data-testid="result" style={{ minHeight: '1.5em', fontWeight: 'bold' }}>
        {engineError
          ? 'エンジンでエラーが発生しました。「最初から」か「学習に戻る」でやり直してください。'
          : status.over
            ? `対局終了：${RESULT_LABEL[status.result] ?? ''}`
            : ''}
      </p>

      <BoardView fen={fen} orientation={orientation} interactive={canMove} onMove={handleMove} />

      <div className="study-controls">
        <button data-testid="back" disabled={thinking} onClick={() => setIndex((i) => Math.max(i - 1, 0))}>◀</button>
        <button data-testid="forward" disabled={thinking} onClick={() => setIndex((i) => Math.min(i + 1, history.length - 1))}>▶</button>
        <button data-testid="restart" disabled={thinking} onClick={() => { setHistory([initialFen]); setIndex(0); setEngineError(false) }}>最初から</button>
        <button data-testid="flip" onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}>盤反転</button>
      </div>
      {!atLast && <p style={{ fontSize: 12, color: '#888' }}>過去の局面を表示中。ここで指すと新しい変化になります。</p>}
    </div>
  )
}
