import { useLocation, Link } from 'react-router-dom'

export default function TabBar() {
  const { pathname } = useLocation()
  const homeActive = pathname === '/' || pathname.startsWith('/study')
  const quizActive = pathname.startsWith('/quiz')
  return (
    <nav className="tab-bar">
      <Link data-testid="tab-home" to="/" aria-current={homeActive ? 'page' : undefined}>
        🏠<span>Home</span>
      </Link>
      <Link data-testid="tab-quiz" to="/quiz" aria-current={quizActive ? 'page' : undefined}>
        🧩<span>クイズ</span>
      </Link>
    </nav>
  )
}
