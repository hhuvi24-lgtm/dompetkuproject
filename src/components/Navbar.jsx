import { useNavigate, useLocation } from 'react-router-dom'

const NAV_ITEMS = [
  { path: '/', icon: '🏠', label: 'Beranda' },
  { path: '/transactions', icon: '📋', label: 'Transaksi' },
  { path: '/budget', icon: '🎯', label: 'Budget' },
  { path: '/debts', icon: '💳', label: 'Hutang' },
  { path: '/settings', icon: '⚙️', label: 'Saya' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <nav className="bottom-nav">
      {NAV_ITEMS.map(item => (
        <button
          key={item.path}
          className={`nav-item ${pathname === item.path ? 'active' : ''}`}
          onClick={() => navigate(item.path)}
        >
          <span className="nav-icon">{item.icon}</span>
          {item.label}
        </button>
      ))}
    </nav>
  )
}
