import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import DictionaryScreen from './DictionaryScreen.jsx'

function renderScreen() {
  return render(<MemoryRouter><DictionaryScreen /></MemoryRouter>)
}

describe('DictionaryScreen', () => {
  it('filters entries by a search query and links to study', () => {
    renderScreen()
    fireEvent.change(screen.getByTestId('dict-search'), { target: { value: 'Najdorf' } })
    const items = screen.getAllByTestId('dict-item')
    expect(items.length).toBeGreaterThan(0)
    // いずれかの項目が Najdorf を含み、/study/dict- へリンク
    const najdorf = items.find((el) => /Najdorf|ナジ|シシリアン/.test(el.textContent))
    expect(najdorf).toBeTruthy()
    expect(najdorf.getAttribute('href')).toMatch(/^\/study\/dict-/)
  })
  it('filters by category chip', () => {
    renderScreen()
    fireEvent.click(screen.getByTestId('cat-1.d4系'))
    const items = screen.getAllByTestId('dict-item')
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((el) => el.textContent.includes('1.d4系'))).toBe(true)
  })
})
