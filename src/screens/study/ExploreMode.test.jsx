import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { normalizeCurated } from '../../data/openingModel.js'
import ExploreMode from './ExploreMode.jsx'

vi.mock('../../components/BoardView.jsx', () => ({
  default: ({ onMove }) => (
    <div>
      <button data-testid="m-e4" onClick={() => onMove('e2', 'e4')}>e4</button>
      <button data-testid="m-e5" onClick={() => onMove('e7', 'e5')}>e5</button>
      <button data-testid="m-a3" onClick={() => onMove('a2', 'a3')}>a3</button>
    </div>
  ),
}))

const italian = normalizeCurated({ id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4','e5','Nf3','Nc6','Bc4'] })

describe('ExploreMode', () => {
  it('shows matching opening names as moves are played', () => {
    render(<ExploreMode opening={italian} />)
    fireEvent.click(screen.getByTestId('m-e4'))
    fireEvent.click(screen.getByTestId('m-e5'))
    expect(screen.getByTestId('match-names').textContent).toContain('イタリアン・ゲーム')
  })
  it('reports off-book when no line matches', () => {
    render(<ExploreMode opening={italian} />)
    fireEvent.click(screen.getByTestId('m-e4'))
    fireEvent.click(screen.getByTestId('m-e5'))
    fireEvent.click(screen.getByTestId('m-a3'))
    expect(screen.getByTestId('match-names').textContent).toContain('定跡から外れました')
  })
})
