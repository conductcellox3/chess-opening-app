import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

import NextMoveQuiz from './NextMoveQuiz.jsx'

const q = {
  type: 'next-move', openingId: 'italian-game', variationId: null,
  prompt: '次の一手を指してください',
  payload: {
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    answerFrom: 'g1', answerTo: 'f3', answerSan: 'Nf3', sideToMove: 'white',
  },
}

// BoardView をモックして onMove を直接叩けるボタンに差し替え
vi.mock('../components/BoardView.jsx', () => ({
  default: ({ onMove }) => (
    <div>
      <button data-testid="play-correct" onClick={() => onMove('g1', 'f3')}>correct</button>
      <button data-testid="play-wrong" onClick={() => onMove('e1', 'e2')}>wrong</button>
    </div>
  ),
}))

describe('NextMoveQuiz', () => {
  it('accepts the correct move', () => {
    render(<NextMoveQuiz questions={[q]} onFinish={() => {}} />)
    fireEvent.click(screen.getByTestId('play-correct'))
    expect(screen.getByTestId('feedback').textContent).toContain('正解')
  })
  it('rejects a wrong move and calls onFinish with the score', () => {
    const onFinish = vi.fn()
    render(<NextMoveQuiz questions={[q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('play-wrong'))
    expect(screen.getByTestId('feedback').textContent).toContain('不正解')
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(0, 1)
  })
  it('advances through multiple questions and reports the partial score', () => {
    const onFinish = vi.fn()
    render(<NextMoveQuiz questions={[q, q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('play-correct')) // Q1 correct
    fireEvent.click(screen.getByTestId('next-q'))
    fireEvent.click(screen.getByTestId('play-wrong'))   // Q2 wrong
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(1, 2)
  })
})
