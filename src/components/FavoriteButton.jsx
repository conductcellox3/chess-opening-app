import { useState } from 'react'
import { isFavorite, toggleFavorite } from '../data/UserData.js'

/**
 * オープニングのお気に入りトグル。Link 内でも遷移させない。
 * @param {{id:string, onToggle?:(favs:string[])=>void}} props
 */
export default function FavoriteButton({ id, onToggle }) {
  const [fav, setFav] = useState(() => isFavorite(id))

  function handleClick(e) {
    e.preventDefault()
    e.stopPropagation()
    const next = toggleFavorite(id)
    setFav(next.includes(id))
    if (onToggle) onToggle(next)
  }

  return (
    <button
      data-testid="fav-btn"
      onClick={handleClick}
      aria-pressed={fav}
      aria-label={fav ? 'お気に入り解除' : 'お気に入り登録'}
      style={{ border: 'none', background: 'none', fontSize: 22, lineHeight: 1, padding: 4, cursor: 'pointer' }}
    >
      {fav ? '⭐' : '☆'}
    </button>
  )
}
