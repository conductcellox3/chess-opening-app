import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ReorderQuiz from './ReorderQuiz.jsx'

vi.mock('../components/BoardView.jsx', () => ({ default: ({ fen }) => <div data-testid="board" data-fen={fen} /> }))

const q = {
  type: 'reorder', openingId: 'sicilian-defense', variationId: null,
  name: 'シシリアン・ディフェンス',
  prompt: '手を正しい順にタップしてください',
  payload: { orderedSans: ['e4', 'c5'], shuffledSans: ['c5', 'e4'] },
}

describe('ReorderQuiz', () => {
  it('shows the opening name for the question', () => {
    render(<ReorderQuiz questions={[q]} onFinish={() => {}} />)
    expect(screen.getByTestId('reorder-name').textContent).toContain('シシリアン・ディフェンス')
  })
  it('accepts moves tapped in the correct order and finishes', () => {
    const onFinish = vi.fn()
    render(<ReorderQuiz questions={[q]} onFinish={onFinish} />)
    fireEvent.click(screen.getByTestId('chip-e4'))  // 正しい最初の手
    fireEvent.click(screen.getByTestId('chip-c5'))  // 次
    expect(screen.getByTestId('feedback').textContent).toContain('クリア')
    fireEvent.click(screen.getByTestId('next-q'))
    expect(onFinish).toHaveBeenCalledWith(1, 1)
  })
  it('rejects a wrong tap', () => {
    render(<ReorderQuiz questions={[q]} onFinish={() => {}} />)
    fireEvent.click(screen.getByTestId('chip-c5')) // 順番違い
    expect(screen.getByTestId('feedback').textContent).toContain('違います')
  })
})
