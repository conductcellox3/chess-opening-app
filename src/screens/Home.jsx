import { Link } from 'react-router-dom'
import { getFeaturedOpenings } from '../data/OpeningStore.js'
import FavoriteButton from '../components/FavoriteButton.jsx'

export default function Home() {
  const openings = getFeaturedOpenings()
  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ fontSize: 20 }}>主要オープニング</h1>
      <div style={{ display: 'grid', gap: 10 }}>
        {openings.map((o) => (
          <Link key={o.id} to={`/study/${o.id}`}
            style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{ border: '1px solid #ddd', borderRadius: 10, padding: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontWeight: 'bold' }}>{o.name}</div>
                <FavoriteButton id={o.id} />
              </div>
              <div style={{ fontSize: 12, color: '#888' }}>{o.category}</div>
              <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
                {o.summary.length > 60 ? o.summary.slice(0, 60) + '…' : o.summary}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
