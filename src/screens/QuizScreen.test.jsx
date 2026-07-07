import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import QuizScreen from './QuizScreen.jsx'
import { toggleFavorite } from '../data/UserData.js'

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

  it('starts a reorder session filtered to a category', () => {
    renderScreen()
    fireEvent.click(screen.getByTestId('type-reorder'))
    // pick a real category range (exact string from curated data)
    fireEvent.click(screen.getByTestId('range-1.e4 e5 (オープンゲーム)'))
    fireEvent.click(screen.getByTestId('start'))
    // reorder quiz renders its prompt (no crash, correct dispatch)
    expect(screen.getByText(/正しい順にタップ/)).toBeInTheDocument()
  })

  it('runs a favorites-range next-move session', () => {
    localStorage.clear()
    toggleFavorite('italian-game')
    renderScreen()
    fireEvent.click(screen.getByTestId('type-next-move'))
    fireEvent.click(screen.getByTestId('range-favorites'))
    fireEvent.click(screen.getByTestId('start'))
    fireEvent.click(screen.getByTestId('finish'))
    expect(screen.getByTestId('score').textContent).toMatch(/100\s*%/)
  })

  it('shows the cannot-build message for an empty favorites range', () => {
    localStorage.clear()
    renderScreen()
    fireEvent.click(screen.getByTestId('type-next-move'))
    fireEvent.click(screen.getByTestId('range-favorites'))
    fireEvent.click(screen.getByTestId('start'))
    expect(screen.getByText(/問題を作れません/)).toBeInTheDocument()
  })
})
