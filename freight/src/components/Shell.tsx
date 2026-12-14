import { NavLink, Outlet, useNavigate } from 'react-router-dom'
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
  return (
    <div className="shell">
      <div className="simulation-banner" role="status">
        <strong>Simulation</strong> — all data is synthetic
      </div>
      <header className="shell-header">
        <span className="brand">Freight Portal</span>
        <nav aria-label="Main">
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
      <main>
        <Outlet />
      </main>
    </div>
  )
}
