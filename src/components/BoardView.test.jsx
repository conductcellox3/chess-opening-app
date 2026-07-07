import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import BoardView from './BoardView.jsx'
import { START_FEN } from '../engine/ChessEngine.js'

describe('BoardView', () => {
  it('exposes the current fen via data-fen', () => {
    render(<BoardView fen={START_FEN} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
  })
})

describe('BoardView interactive', () => {
  it('defaults to non-interactive', () => {
    render(<BoardView fen={START_FEN} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-interactive', 'false')
  })
  it('marks interactive when enabled', () => {
    render(<BoardView fen={START_FEN} interactive onMove={() => {}} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-interactive', 'true')
  })
})
