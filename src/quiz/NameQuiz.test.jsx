import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import NameQuiz from './NameQuiz.jsx'

vi.mock('../components/BoardView.jsx', () => ({ default: () => <div data-testid="board" /> }))

const q = {
  type: 'name', openingId: 'italian-game', variationId: null,
  prompt: 'この手順のオープニング名は？',
  payload: { moves: ['e4','e5','Nf3','Nc6','Bc4'], choices: ['シシリアン・ディフェンス', 'イタリアン・ゲーム'], answerIndex: 1 },
}

describe('NameQuiz', () => {
  it('marks a correct choice and finishes with score', () => {
    const onFinish = vi.fn()
    render(<NameQuiz questions={[q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('choice-1'))
    expect(screen.getByTestId('feedback').textContent).toContain('正解')
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(1, 1)
  })
  it('marks a wrong choice', () => {
    render(<NameQuiz questions={[q]} onFinish={() => {}} />)
    fireEvent.click(screen.getByTestId('choice-0'))
    expect(screen.getByTestId('feedback').textContent).toContain('不正解')
  })
})
