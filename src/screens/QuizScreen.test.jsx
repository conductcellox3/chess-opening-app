import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuizScreen from './QuizScreen.jsx'

// 出題UIはモックして即 onFinish を呼べるボタンにする
vi.mock('../quiz/NextMoveQuiz.jsx', () => ({
  default: ({ questions, onFinish }) => (
    <button data-testid="finish" onClick={() => onFinish(questions.length, questions.length)}>finish</button>
  ),
}))

function renderScreen() {
  return render(<MemoryRouter><QuizScreen /></MemoryRouter>)
}

describe('QuizScreen', () => {
  it('runs a next-move session and shows a perfect score', () => {
    renderScreen()
    fireEvent.click(screen.getByTestId('type-next-move'))
    fireEvent.click(screen.getByTestId('start'))
    fireEvent.click(screen.getByTestId('finish'))
    expect(screen.getByTestId('score').textContent).toMatch(/100\s*%/)
  })
})
