import { useLocation, Link } from 'react-router-dom'

export default function TabBar() {
  const { pathname } = useLocation()
  const homeActive = pathname === '/' || pathname.startsWith('/study')
  const dictActive = pathname.startsWith('/dictionary')
  const quizActive = pathname.startsWith('/quiz')
  return (
    <nav className="tab-bar">
      <Link data-testid="tab-home" to="/" aria-current={homeActive ? 'page' : undefined}>
        🏠<span>Home</span>
      </Link>
      <Link data-testid="tab-dictionary" to="/dictionary" aria-current={dictActive ? 'page' : undefined}>
        📖<span>辞典</span>
      </Link>
      <Link data-testid="tab-quiz" to="/quiz" aria-current={quizActive ? 'page' : undefined}>
        🧩<span>クイズ</span>
      </Link>
    </nav>
  )
}
