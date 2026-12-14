import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '../auth'
import { NotificationBell } from '../notifications/NotificationBell'

export const NAV_ITEMS = [
  { label: 'Quotes', to: '/quotes' },
  { label: 'Bookings', to: '/bookings' },
  { label: 'Shipments', to: '/shipments' },
  { label: 'Tracking', to: '/tracking' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Address book', to: '/addresses' },
] as const

export function Shell() {
  const { user, signOut } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  const onNavKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && menuOpen) {
      setMenuOpen(false)
      toggleRef.current?.focus()
    }
  }

  return (
    <div className="shell">
      <a
        href="#main-content"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          mainRef.current?.focus()
        }}
      >
        Skip to main content
      </a>
      <div className="simulation-banner no-print" role="status">
        <strong>Simulation</strong> — all data is synthetic
      </div>
      <header className="shell-header no-print">
        <span className="brand">Freight Portal</span>
        <button
          type="button"
          className="nav-toggle"
          ref={toggleRef}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((o) => !o)}
          onKeyDown={onNavKeyDown}
        >
          Menu
        </button>
        <nav aria-label="Main" id="main-nav" className="no-print" data-open={menuOpen} onKeyDown={onNavKeyDown}>
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to}>{item.label}</NavLink>
              </li>
            ))}
            {user?.role === 'Dispatcher' && (
              <li>
                <NavLink to="/rates">Rate card</NavLink>
              </li>
            )}
            <li>
              <NavLink to="/track">Track a shipment</NavLink>
            </li>
          </ul>
        </nav>
        {user && (
          <div className="session-user">
            <NotificationBell username={user.username} />
            <span data-testid="current-user">
              {user.displayName} ({user.role})
            </span>
            <button
              type="button"
              onClick={() => {
                signOut()
                navigate('/signin', { replace: true })
              }}
            >
              Sign out
            </button>
          </div>
        )}
      </header>
      <main id="main-content" tabIndex={-1} ref={mainRef}>
        <Outlet />
      </main>
    </div>
  )
}
