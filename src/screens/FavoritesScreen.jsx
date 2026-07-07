import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getFavorites } from '../data/UserData.js'
import { getOpeningById } from '../data/OpeningStore.js'
import FavoriteButton from '../components/FavoriteButton.jsx'

export default function FavoritesScreen() {
  const [favIds, setFavIds] = useState(() => getFavorites())
  const openings = favIds.map((id) => getOpeningById(id)).filter(Boolean)

  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ fontSize: 20 }}>⭐ お気に入り</h1>
      {openings.length === 0 ? (
        <p style={{ color: '#888' }}>学習盤やホームの ⭐ で登録できます。</p>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {openings.map((o) => (
            <div key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 6, border: '1px solid #eee', borderRadius: 8, padding: '8px 10px' }}>
              <Link data-testid="fav-item" to={`/study/${o.id}`} style={{ flex: 1, textDecoration: 'none', color: 'inherit' }}>
                <div style={{ fontWeight: 'bold' }}>{o.name}</div>
                <div style={{ fontSize: 12, color: '#888' }}>{o.eco}・{o.category}</div>
              </Link>
              <FavoriteButton id={o.id} onToggle={(next) => setFavIds(next)} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
