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
})
