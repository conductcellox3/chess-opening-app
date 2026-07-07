import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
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
})
