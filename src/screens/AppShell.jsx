import { Outlet } from 'react-router-dom'
import TabBar from '../components/TabBar.jsx'

export default function AppShell() {
  return (
    <div className="app-shell">
      <main className="app-main"><Outlet /></main>
      <TabBar />
    </div>
  )
}
