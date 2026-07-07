import { describe, it, expect, beforeEach } from 'vitest'
import { getFavorites, isFavorite, toggleFavorite, getDifficulty, setDifficulty } from './UserData.js'

beforeEach(() => localStorage.clear())

describe('UserData favorites', () => {
  it('starts empty', () => {
    expect(getFavorites()).toEqual([])
    expect(isFavorite('italian-game')).toBe(false)
  })
  it('toggles a favorite on and off, persisting', () => {
    expect(toggleFavorite('italian-game')).toEqual(['italian-game'])
    expect(isFavorite('italian-game')).toBe(true)
    expect(getFavorites()).toEqual(['italian-game'])
    expect(toggleFavorite('italian-game')).toEqual([])
    expect(isFavorite('italian-game')).toBe(false)
  })
  it('keeps multiple favorites', () => {
    toggleFavorite('a')
    toggleFavorite('b')
    expect(getFavorites()).toEqual(['a', 'b'])
  })
  it('recovers from corrupted storage', () => {
    localStorage.setItem('chess-app:favorites', '{not json')
    expect(getFavorites()).toEqual([])
  })
})

describe('UserData difficulty', () => {
  it('defaults to medium and persists a choice', () => {
    expect(getDifficulty()).toBe('medium')
    setDifficulty('strong')
    expect(getDifficulty()).toBe('strong')
  })
})
