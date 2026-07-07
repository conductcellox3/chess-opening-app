import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { searchDictionary, getCategories } from '../data/OpeningStore.js'
import FavoriteButton from '../components/FavoriteButton.jsx'

const LIMIT = 200

export default function DictionaryScreen() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const categories = useMemo(() => getCategories(), [])
  const results = useMemo(() => searchDictionary(query, category), [query, category])
  const shown = results.slice(0, LIMIT)

  return (
    <div style={{ padding: 12 }}>
      <h1 style={{ fontSize: 20 }}>📖 辞典</h1>
      <input
        data-testid="dict-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="オープニング名で検索（日本語 / 英語）"
        style={{ width: '100%', padding: 10, fontSize: 15, borderRadius: 8, border: '1px solid #ccc' }}
      />
      <div className="variation-chips" style={{ marginTop: 8 }}>
        <button data-testid="cat-all" onClick={() => setCategory('all')} aria-pressed={category === 'all'}>全て</button>
        {categories.map((c) => (
          <button key={c} data-testid={`cat-${c}`} onClick={() => setCategory(c)} aria-pressed={category === c}>{c}</button>
        ))}
      </div>

      <p style={{ fontSize: 12, color: '#888', margin: '8px 0' }}>
        {results.length}件
        {results.length > LIMIT ? `中 ${LIMIT}件を表示。検索で絞ってください。` : ''}
      </p>

      <div style={{ display: 'grid', gap: 6 }}>
        {shown.map((o) => (
          <Link key={o.id} data-testid="dict-item" to={`/study/${o.id}`}
            style={{ textDecoration: 'none', color: 'inherit', border: '1px solid #eee', borderRadius: 8, padding: '8px 10px' }}>
            <div style={{ fontSize: 12, color: '#888' }}>{o.eco}・{o.category}・{o.trunk.length}手</div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <div style={{ fontWeight: 'bold' }}>{o.name}</div>
              <FavoriteButton id={o.id} />
            </div>
            {o.nameJa && o.nameEn !== o.name && (
              <div style={{ fontSize: 12, color: '#888' }}>{o.nameEn}</div>
            )}
          </Link>
        ))}
        {shown.length === 0 && <p style={{ color: '#888' }}>該当なし</p>}
      </div>
    </div>
  )
}
