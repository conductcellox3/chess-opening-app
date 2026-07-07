import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './screens/Home.jsx'
import StudyBoard from './screens/StudyBoard.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/study/:openingId" element={<StudyBoard />} />
      </Routes>
    </BrowserRouter>
  )
}
