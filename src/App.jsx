import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './hooks/useAuth.jsx'
import Login from './pages/Login.jsx'
import Setup from './pages/Setup.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Transactions from './pages/Transactions.jsx'
import Budget from './pages/Budget.jsx'
import Debts from './pages/Debts.jsx'
import Settings from './pages/Settings.jsx'
import Navbar from './components/Navbar.jsx'

function AppRoutes() {
  const { user, group, loading } = useAuth()

  if (loading) {
    return (
      <div className="loading-screen">
        <div style={{ fontSize: 32 }}>💰</div>
        <p>Memuat DompetKu...</p>
      </div>
    )
  }

  if (!user) return <Login />

  if (!group) return <Setup />

  return (
    <div className="app-shell">
      <div className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/budget" element={<Budget />} />
          <Route path="/debts" element={<Debts />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </div>
      <Navbar />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
