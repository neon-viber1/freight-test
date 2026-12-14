import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'

const LINKS: Record<string, string> = {
  Quotes: '/quotes',
  Bookings: '/bookings',
  Shipments: '/shipments',
  Tracking: '/tracking',
  Dashboard: '/dashboard',
  'Address book': '/addresses',
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.sessionStorage.clear()
  window.sessionStorage.setItem(
    'freight.session',
    JSON.stringify({ username: 'shipper@demo.test', displayName: 'Sam Shipper', role: 'Shipper' }),
  )
})

describe('Shell', () => {
  it('keeps the banner and navigation on /signin when signed out', () => {
    window.sessionStorage.clear()
    renderAt('/signin')
    expect(screen.getByRole('status')).toHaveTextContent('Simulation')
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it.each(['/', '/quotes', '/bookings', '/shipments', '/tracking', '/dashboard', '/addresses', '/nope'])(
    'shows the Simulation banner and navigation at %s',
    (path) => {
      renderAt(path)
      expect(screen.getByRole('status')).toHaveTextContent('Simulation')
      const nav = screen.getByRole('navigation', { name: 'Main' })
      for (const [label, href] of Object.entries(LINKS)) {
        expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', href)
      }
    },
  )

  it('redirects / to Quotes', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Quotes' })).toBeInTheDocument()
  })

  it('shows Not found for unknown paths', () => {
    renderAt('/nope')
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
  })

  it('keeps the banner while navigating', async () => {
    renderAt('/quotes')
    await userEvent.click(screen.getByRole('link', { name: 'Tracking' }))
    expect(screen.getByRole('heading', { name: 'Tracking' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Simulation')
  })
})
