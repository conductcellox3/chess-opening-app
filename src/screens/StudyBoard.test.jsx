import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { START_FEN } from '../engine/ChessEngine.js'
import { detailUrl } from '../data/detailUrl.js'
import { searchDictionary } from '../data/OpeningStore.js'
import StudyBoard from './StudyBoard.jsx'

vi.mock('../engine/createEngine.js', () => ({ createEngine: () => ({ init: () => Promise.resolve(), setSkill: () => {}, bestMove: () => Promise.resolve('e7e5'), dispose: () => {} }) }))
vi.mock('./PlayVsEngine.jsx', () => ({ default: () => <div data-testid="play-screen">対局</div> }))

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/study/:openingId" element={<StudyBoard />} /></Routes>
    </MemoryRouter>
  )
}

describe('StudyBoard shell', () => {
  it('shows the opening name and guide mode by default', () => {
    renderAt('/study/italian-game')
    expect(screen.getByRole('heading', { name: 'イタリアン・ゲーム' })).toBeInTheDocument()
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
    expect(screen.getByTestId('mode-guide')).toHaveAttribute('aria-pressed', 'true')
  })
  it('switches to quiz and explore mode tabs', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('mode-explore'))
    expect(screen.getByTestId('mode-explore')).toHaveAttribute('aria-pressed', 'true')
  })
  it('shows not-found for unknown opening', () => {
    renderAt('/study/nope')
    expect(screen.getByText('オープニングが見つかりません')).toBeInTheDocument()
  })
  it('shows an external detail link for the opening', () => {
    renderAt('/study/italian-game')
    const link = screen.getByTestId('detail-link')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('href')).toContain('google.com/search')
  })
  it('renders a dictionary opening in guide mode', () => {
    const dictOpening = searchDictionary('Najdorf', 'all')[0]
    expect(dictOpening.id).toMatch(/^dict-/)
    renderAt(`/study/${dictOpening.id}`)
    // guide mode board is present and the study controls render (no crash on trunk-only, no variations)
    expect(screen.getByTestId('board')).toBeInTheDocument()
    expect(screen.getByTestId('next')).toBeInTheDocument()
    expect(screen.getByTestId('var-trunk')).toBeInTheDocument()
  })
  it('shows a favorite toggle for the opening', () => {
    renderAt('/study/italian-game')
    expect(screen.getByTestId('fav-btn')).toBeInTheDocument()
  })
  it('enters play mode from the guide button', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('play-from-here'))
    expect(screen.getByTestId('play-screen')).toBeInTheDocument()
  })
  it('enters play mode from the explore button', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('mode-explore'))
    fireEvent.click(screen.getByTestId('play-from-here'))
    expect(screen.getByTestId('play-screen')).toBeInTheDocument()
  })
})
