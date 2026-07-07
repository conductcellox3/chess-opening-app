import { BrowserRouter, Routes, Route } from 'react-router-dom'
import AppShell from './screens/AppShell.jsx'
import Home from './screens/Home.jsx'
import StudyBoard from './screens/StudyBoard.jsx'
import QuizScreen from './screens/QuizScreen.jsx'
import DictionaryScreen from './screens/DictionaryScreen.jsx'
import FavoritesScreen from './screens/FavoritesScreen.jsx'

// GitHub Pages のサブパス配信に対応（本番は '/chess-opening-app/'、開発/テストは '/'）。
const basename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/'

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/dictionary" element={<DictionaryScreen />} />
          <Route path="/study/:openingId" element={<StudyBoard />} />
          <Route path="/quiz" element={<QuizScreen />} />
          <Route path="/quiz/play" element={<QuizScreen />} />
          <Route path="/favorites" element={<FavoritesScreen />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
