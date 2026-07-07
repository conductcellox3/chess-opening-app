import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { START_FEN } from '../engine/ChessEngine.js'
import PlayVsEngine from './PlayVsEngine.jsx'

// BoardView をモックして onMove を叩けるボタンに
vi.mock('../components/BoardView.jsx', () => ({
  default: ({ fen, onMove, interactive }) => (
    <div data-testid="board" data-fen={fen} data-interactive={String(interactive)}>
      <button data-testid="play-e4" onClick={() => onMove('e2', 'e4')}>e4</button>
      <button data-testid="play-nf3" onClick={() => onMove('g1', 'f3')}>Nf3</button>
    </div>
  ),
}))

function mockEngine(reply = 'e7e5') {
  return {
    init: vi.fn().mockResolvedValue(undefined),
    setSkill: vi.fn(),
    bestMove: vi.fn().mockResolvedValue(reply),
    dispose: vi.fn(),
  }
}

describe('PlayVsEngine', () => {
  it('plays your move then the engine replies', async () => {
    const engine = mockEngine('e7e5')
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('play-e4'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalled())
    // エンジンの e7e5 が適用され、黒ポーンが e5 に動いた局面になっている
    await waitFor(() =>
      expect(screen.getByTestId('board').getAttribute('data-fen')).toContain(' w ')
    )
  })
  it('rewinds with back and branches on a new move', async () => {
    const engine = mockEngine('e7e5')
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('play-e4'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalledTimes(1))
    // 2手戻す → 初期局面
    fireEvent.click(screen.getByTestId('back'))
    fireEvent.click(screen.getByTestId('back'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
    // 別の手（Nf3）を指すと分岐して続行（エンジン再応手）
    fireEvent.click(screen.getByTestId('play-nf3'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalledTimes(2))
  })
  it('reports difficulty changes via onDifficultyChange', () => {
    const engine = mockEngine('e7e5')
    const onDifficultyChange = vi.fn()
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} onDifficultyChange={onDifficultyChange} />)
    fireEvent.click(screen.getByTestId('diff-strong'))
    expect(onDifficultyChange).toHaveBeenCalledWith('strong')
    expect(engine.setSkill).toHaveBeenCalled()
  })
})

function deferredEngine() {
  let resolveFn, rejectFn
  const engine = {
    init: vi.fn().mockResolvedValue(undefined),
    setSkill: vi.fn(),
    bestMove: vi.fn(() => new Promise((res, rej) => { resolveFn = res; rejectFn = rej })),
    dispose: vi.fn(),
  }
  return { engine, resolve: (v) => resolveFn(v), reject: (e) => rejectFn(e) }
}

describe('PlayVsEngine hardening', () => {
  it('flipping the board does not lock you out of your turn', () => {
    const engine = mockEngine('e7e5')
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('flip'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-interactive', 'true')
  })
  it('locks back/restart while the engine is thinking', async () => {
    const { engine } = deferredEngine()
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('play-e4'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalled())
    expect(screen.getByTestId('thinking').textContent).toContain('考え中')
    expect(screen.getByTestId('back')).toBeDisabled()
    expect(screen.getByTestId('restart')).toBeDisabled()
  })
  it('unlocks and shows an error if the engine call fails', async () => {
    const { engine, reject } = deferredEngine()
    render(<PlayVsEngine initialFen={START_FEN} engine={engine} onExit={() => {}} />)
    fireEvent.click(screen.getByTestId('play-e4'))
    await waitFor(() => expect(engine.bestMove).toHaveBeenCalled())
    reject(new Error('boom'))
    await waitFor(() => expect(screen.getByTestId('thinking').textContent).not.toContain('考え中'))
    expect(screen.getByTestId('result').textContent).toContain('エラー')
  })
})
