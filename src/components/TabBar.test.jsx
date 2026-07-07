import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import TabBar from './TabBar.jsx'

function renderAt(path) {
  return render(<MemoryRouter initialEntries={[path]}><TabBar /></MemoryRouter>)
}

describe('TabBar', () => {
  it('links to home and quiz', () => {
    renderAt('/')
    expect(screen.getByTestId('tab-home')).toHaveAttribute('href', '/')
    expect(screen.getByTestId('tab-quiz')).toHaveAttribute('href', '/quiz')
  })
  it('marks home active on a /study route', () => {
    renderAt('/study/italian-game')
    expect(screen.getByTestId('tab-home')).toHaveAttribute('aria-current', 'page')
  })
  it('marks quiz active on a /quiz route', () => {
    renderAt('/quiz')
    expect(screen.getByTestId('tab-quiz')).toHaveAttribute('aria-current', 'page')
  })
  it('links to the dictionary and marks it active on /dictionary', () => {
    render(<MemoryRouter initialEntries={['/dictionary']}><TabBar /></MemoryRouter>)
    expect(screen.getByTestId('tab-dictionary')).toHaveAttribute('href', '/dictionary')
    expect(screen.getByTestId('tab-dictionary')).toHaveAttribute('aria-current', 'page')
  })
  it('links to favorites and marks it active on /favorites', () => {
    render(<MemoryRouter initialEntries={['/favorites']}><TabBar /></MemoryRouter>)
    expect(screen.getByTestId('tab-favorites')).toHaveAttribute('href', '/favorites')
    expect(screen.getByTestId('tab-favorites')).toHaveAttribute('aria-current', 'page')
  })
})
