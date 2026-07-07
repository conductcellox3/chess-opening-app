import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom'
import { START_FEN } from '../engine/ChessEngine.js'
import StudyBoard from './StudyBoard.jsx'

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/study/:openingId" element={<StudyBoard />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('StudyBoard guided mode', () => {
  it('starts at the initial position', () => {
    renderAt('/study/italian-game')
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('advances the position when pressing next', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('board')).not.toHaveAttribute('data-fen', START_FEN)
  })

  it('goes back to start with prev', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('next'))
    fireEvent.click(screen.getByTestId('prev'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('does not advance past the end of the line', () => {
    renderAt('/study/italian-game')
    for (let i = 0; i < 8; i++) fireEvent.click(screen.getByTestId('next'))
    const fenAtEnd = screen.getByTestId('board').getAttribute('data-fen')
    fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', fenAtEnd)
  })

  it('switches variation and resets to start', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('next'))
    fireEvent.click(screen.getByTestId('var-giuoco-piano'))
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('shows an opening comment at the right ply', () => {
    renderAt('/study/italian-game')
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('comment').textContent).toContain('f7')
  })

  it('shows a variation comment at the right ply after switching', () => {
    renderAt('/study/italian-game')
    fireEvent.click(screen.getByTestId('var-giuoco-piano'))
    // giuoco-piano: fromPly 5, comment "1" -> absolute ply 6
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('comment').textContent).toContain('静かなゲーム')
  })

  it('shows a not-found message for unknown opening', () => {
    renderAt('/study/nope')
    expect(screen.getByText('オープニングが見つかりません')).toBeInTheDocument()
  })

  it('resets to start when navigating to a different (shorter) opening', () => {
    function Nav() {
      const nav = useNavigate()
      return <button data-testid="go-sicilian" onClick={() => nav('/study/sicilian-defense')}>go</button>
    }
    render(
      <MemoryRouter initialEntries={['/study/italian-game']}>
        <Nav />
        <Routes>
          <Route path="/study/:openingId" element={<StudyBoard />} />
        </Routes>
      </MemoryRouter>
    )
    // advance to ply 4 — past sicilian's max ply (2); stale ply would crash/misindex
    for (let i = 0; i < 4; i++) fireEvent.click(screen.getByTestId('next'))
    fireEvent.click(screen.getByTestId('go-sicilian'))
    expect(screen.getByRole('heading', { name: 'シシリアン・ディフェンス' })).toBeInTheDocument()
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })

  it('does not crash navigating away after selecting a variation', () => {
    function Nav() {
      const nav = useNavigate()
      return <button data-testid="go-sicilian" onClick={() => nav('/study/sicilian-defense')}>go</button>
    }
    render(
      <MemoryRouter initialEntries={['/study/italian-game']}>
        <Nav />
        <Routes>
          <Route path="/study/:openingId" element={<StudyBoard />} />
        </Routes>
      </MemoryRouter>
    )
    fireEvent.click(screen.getByTestId('var-giuoco-piano'))
    fireEvent.click(screen.getByTestId('go-sicilian'))
    expect(screen.getByRole('heading', { name: 'シシリアン・ディフェンス' })).toBeInTheDocument()
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })
})
