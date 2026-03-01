// ─── App.jsx ─────────────────────────────────────────────────────────────────
// Root component. Handles auth, routing, and layout shell.
// No Supabase dependency — login is validated against local state.

import { useState } from 'react'
import { AppProvider, useApp } from './context/AppContext'
import { WeatherProvider } from './context/WeatherContext'

import Sidebar  from './components/layout/Sidebar'
import Topbar   from './components/layout/Topbar'
import Login    from './pages/Login'

import Dashboard            from './pages/Dashboard'
import MapPage              from './pages/MapPage'
import IncidentsPage        from './pages/IncidentsPage'
import AlertsPage           from './pages/AlertsPage'
import EvacuationPage       from './pages/EvacuationPage'
import ResidentsPage        from './pages/ResidentsPage'
import ResourcesPage        from './pages/ResourcesPage'
import ReportsPage          from './pages/ReportsPage'
import RiskIntelligencePage from './pages/RiskIntelligencePage'
import UsersPage            from './pages/UsersPage'
import ActivityLogPage      from './pages/ActivityLogPage'

// ── Page registry ─────────────────────────────────────────────────────────────
const PAGES = {
  dashboard:    Dashboard,
  map:          MapPage,
  incidents:    IncidentsPage,
  alerts:       AlertsPage,
  evacuation:   EvacuationPage,
  residents:    ResidentsPage,
  resources:    ResourcesPage,
  reports:      ReportsPage,
  intelligence: RiskIntelligencePage,
  users:        UsersPage,
  activity:     ActivityLogPage,
}

// ── App shell (rendered after login) ─────────────────────────────────────────
function Shell() {
  const { loginUser, loading, dbError } = useApp()
  const [user,       setUser]       = useState(null)
  const [activePage, setActivePage] = useState('dashboard')

  if (dbError) {
    return (
      <div className="login-pg">
        <div className="login-card">
          <div style={{ textAlign: 'center', padding: 40, color: 'red' }}>
            <p>Database error:</p>
            <pre>{dbError}</pre>
          </div>
        </div>
      </div>
    )
  }

  // while initial dataset loads from supabase, show a simple message
  if (loading) {
    return (
      <div className="login-pg">
        <div className="login-card">
          <div style={{ textAlign: 'center', padding: 40 }}>
            <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: 24 }}></i>
            <div>Loading data…</div>
          </div>
        </div>
      </div>
    )
  }

  const handleLogin = async (email, password) => {
    const result = await loginUser(email, password)
    if (result.success) setUser(result.user)
    return result
  }

  const handleLogout = () => {
    setUser(null)
    setActivePage('dashboard')
  }

  // ── Login ───────────────────────────────────────────────────────────────────
  if (!user) return <Login onLogin={handleLogin} />

  // ── Main app ────────────────────────────────────────────────────────────────
  const PageComponent = PAGES[activePage] || Dashboard
  return (
    <div className="app-shell">
      <Sidebar activePage={activePage} setActivePage={setActivePage} currentUser={user} />
      <div className="app-main">
        <Topbar activePage={activePage} currentUser={user} onLogout={handleLogout} />
        <div className="page-body">
          <PageComponent />
        </div>
      </div>
    </div>
  )
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <AppProvider>
      <WeatherProvider>
        <Shell />
      </WeatherProvider>
    </AppProvider>
  )
}
