import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { START_FEN } from '../../engine/ChessEngine.js'
import { normalizeCurated } from '../../data/openingModel.js'
import GuideMode from './GuideMode.jsx'

const italian = normalizeCurated({
  id: 'italian-game', name: 'イタリアン・ゲーム', moves: ['e4','e5','Nf3','Nc6','Bc4'],
  comments: { 5: 'ビショップを c4 へ。相手の弱点 f7 を睨む狙い。' },
  variations: [{ id: 'giuoco-piano', name: 'ジウオコ・ピアノ', fromPly: 5, moves: ['Bc5','c3','Nf6'], comments: { 1: '静かなゲーム' } }],
})

describe('GuideMode', () => {
  it('starts at the initial position and advances', () => {
    render(<GuideMode opening={italian} />)
    expect(screen.getByTestId('board')).toHaveAttribute('data-fen', START_FEN)
    fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('board')).not.toHaveAttribute('data-fen', START_FEN)
  })
  it('shows a variation comment at its ply after switching', () => {
    render(<GuideMode opening={italian} />)
    fireEvent.click(screen.getByTestId('var-giuoco-piano'))
    for (let i = 0; i < 6; i++) fireEvent.click(screen.getByTestId('next'))
    expect(screen.getByTestId('comment').textContent).toContain('静かなゲーム')
  })
})
