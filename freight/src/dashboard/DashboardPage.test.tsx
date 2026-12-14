import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'
import { resetDemo } from '../tracking'

function Loc() {
  return <output data-testid="loc">{useLocation().pathname}</output>
}

function renderAt(path: string, role?: 'Shipper' | 'Dispatcher') {
  if (role) {
    const username = role === 'Shipper' ? 'shipper@demo.test' : 'dispatcher@demo.test'
    window.sessionStorage.setItem('freight.session', JSON.stringify({ username, displayName: 'X', role }))
  }
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider><App /><Loc /></SessionProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.sessionStorage.clear()
  resetDemo()
})

describe('DashboardPage', () => {
  it('shows tiles, chart and exceptions for a Dispatcher, in order', async () => {
    renderAt('/dashboard', 'Dispatcher')
    await screen.findByRole('list', { name: 'Key figures' })
    const tile = (name: string) => screen.getByText(name).closest('li')!
    expect(within(tile('Shipments in transit')).getByText('7')).toBeInTheDocument()
    expect(within(tile('Delivered on time')).getByText('67%')).toBeInTheDocument()
    expect(within(tile('Open exceptions')).getByText('0')).toBeInTheDocument()
    expect(within(tile('Bookings today')).getByText('0')).toBeInTheDocument()
    expect(screen.getByText('No open exceptions.')).toBeInTheDocument()
    const tiles = screen.getByRole('list', { name: 'Key figures' })
    const chart = screen.getByRole('img', { name: /Shipments by status/ })
    const exc = screen.getByRole('heading', { name: 'Exceptions' })
    expect(tiles.compareDocumentPosition(chart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(chart.compareDocumentPosition(exc) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('gives the chart text alternatives matching the data table', async () => {
    renderAt('/dashboard', 'Dispatcher')
    const chart = await screen.findByRole('img', { name: /Shipments by status/ })
    const bars = chart.querySelectorAll('rect')
    expect(bars).toHaveLength(7)
    expect(bars[5]).toHaveAttribute('aria-label', 'delivered: 3 shipments')
    const rows = within(screen.getByRole('table', { name: 'Shipments by status' })).getAllByRole('row').slice(1)
    expect(rows.map((r) => r.textContent)).toEqual([
      'created2', 'booked2', 'in_transit3', 'at_customs2', 'delayed2', 'delivered3', 'cancelled1',
    ])
  })

  it('redirects a Shipper to /shipments with a message', async () => {
    renderAt('/dashboard', 'Shipper')
    expect(await screen.findByRole('alert')).toHaveTextContent('The dashboard is only available to Dispatchers.')
    expect(screen.getByTestId('loc')).toHaveTextContent('/shipments')
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument()
  })

  it('sends signed-out users to sign in', async () => {
    renderAt('/dashboard')
    expect(await screen.findByTestId('loc')).toHaveTextContent('/signin')
  })
})
