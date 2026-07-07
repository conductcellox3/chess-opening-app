import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom'
import FavoriteButton from './FavoriteButton.jsx'

beforeEach(() => localStorage.clear())

describe('FavoriteButton', () => {
  it('toggles favorite state and calls onToggle', () => {
    const onToggle = vi.fn()
    render(<FavoriteButton id="italian-game" onToggle={onToggle} />)
    const btn = screen.getByTestId('fav-btn')
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
    expect(onToggle).toHaveBeenCalledWith(['italian-game'])
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'false')
  })

  it('does not navigate when tapped inside a Link', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={
            <Link to="/study/italian-game" data-testid="card">
              <FavoriteButton id="italian-game" />
            </Link>
          } />
          <Route path="/study/:id" element={<div data-testid="study-page">study</div>} />
        </Routes>
      </MemoryRouter>
    )
    fireEvent.click(screen.getByTestId('fav-btn'))
    // still on the card route, did not navigate to the study page
    expect(screen.queryByTestId('study-page')).toBeNull()
    expect(screen.getByTestId('card')).toBeInTheDocument()
  })
})
