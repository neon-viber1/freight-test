import { NavLink, Outlet } from 'react-router-dom'

export const NAV_ITEMS = [
  { label: 'Quotes', to: '/quotes' },
  { label: 'Bookings', to: '/bookings' },
  { label: 'Shipments', to: '/shipments' },
  { label: 'Tracking', to: '/tracking' },
  { label: 'Dashboard', to: '/dashboard' },
] as const

export function Shell() {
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
          </ul>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}
