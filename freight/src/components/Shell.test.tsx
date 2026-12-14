import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'

const LINKS: Record<string, string> = {
  Quotes: '/quotes',
  Bookings: '/bookings',
  Shipments: '/shipments',
  Tracking: '/tracking',
  Dashboard: '/dashboard',
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('Shell', () => {
  it.each(['/', '/quotes', '/bookings', '/shipments', '/tracking', '/dashboard', '/nope'])(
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
