import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from './Home.jsx'

describe('Home', () => {
  it('lists featured openings with links to study', () => {
    render(<MemoryRouter><Home /></MemoryRouter>)
    const link = screen.getByRole('link', { name: /イタリアン・ゲーム/ })
    expect(link).toHaveAttribute('href', '/study/italian-game')
  })
})
