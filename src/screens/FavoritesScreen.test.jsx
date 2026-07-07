import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { toggleFavorite } from '../data/UserData.js'
import FavoritesScreen from './FavoritesScreen.jsx'

beforeEach(() => localStorage.clear())

function renderScreen() {
  return render(<MemoryRouter><FavoritesScreen /></MemoryRouter>)
}

describe('FavoritesScreen', () => {
  it('shows an empty message when there are no favorites', () => {
    renderScreen()
    expect(screen.getByText(/⭐ で登録/)).toBeInTheDocument()
  })
  it('lists favorited openings and links to study', () => {
    toggleFavorite('italian-game')
    renderScreen()
    const item = screen.getByTestId('fav-item')
    expect(item).toHaveAttribute('href', '/study/italian-game')
    expect(item.textContent).toContain('イタリアン・ゲーム')
  })
  it('removes an item when unfavorited', () => {
    toggleFavorite('italian-game')
    renderScreen()
    fireEvent.click(screen.getByTestId('fav-btn'))
    expect(screen.queryByTestId('fav-item')).toBeNull()
  })
})
