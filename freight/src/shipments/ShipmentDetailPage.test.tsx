import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'
import { demoTracking, resetDemo } from '../tracking'

async function renderAt(path: string, role: 'Shipper' | 'Dispatcher' = 'Dispatcher') {
  const username = role === 'Shipper' ? 'shipper@demo.test' : 'dispatcher@demo.test'
  window.sessionStorage.setItem('freight.session', JSON.stringify({ username, displayName: 'X', role }))
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider><App /></SessionProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1 })
  await screen.findByRole('heading', { level: 1, name: /REF-|not found/i })
}

const timeline = () => within(screen.getByRole('heading', { level: 2, name: 'Timeline' }).parentElement!.querySelector('ol')!).getAllByRole('listitem').map((li) => li.querySelector('.badge')!.textContent)

beforeEach(() => {
  window.sessionStorage.clear()
  resetDemo()
})

describe('ShipmentDetailPage', () => {
  it('renders all sections for a delivered shipment, newest first', async () => {
    await renderAt('/shipments/shp-007')
    expect(screen.getByRole('heading', { level: 1, name: 'REF-007' })).toBeInTheDocument()
    for (const h of ['Summary', 'Parties', 'Packages', 'Timeline']) {
      expect(screen.getByRole('heading', { level: 2, name: h })).toBeInTheDocument()
    }
    expect(timeline()).toEqual([
      'Delivered', 'Out for delivery', 'Arrived destination hub', 'In transit', 'Departed origin', 'Picked up', 'Booked',
    ])
    expect(screen.getByText('Total chargeable weight: 12 kg')).toBeInTheDocument()
  })

  it('lists partial events for an in-transit shipment', async () => {
    await renderAt('/shipments/shp-003')
    expect(timeline()).toEqual(['In transit', 'Departed origin', 'Picked up', 'Booked'])
  })

  it('shows an empty timeline message for a cancelled shipment', async () => {
    await renderAt('/shipments/shp-009')
    expect(screen.getByText('No tracking events yet.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Packages' })).toBeInTheDocument()
  })

  it('shows not-found for unknown ids with a link back', async () => {
    await renderAt('/shipments/nope%20x')
    expect(screen.getByRole('heading', { name: 'Shipment not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to shipments' })).toHaveAttribute('href', '/shipments')
    expect(screen.queryByRole('heading', { name: 'Summary' })).not.toBeInTheDocument()
  })

  it('scopes shippers to their own shipments', async () => {
    await renderAt('/shipments/shp-001', 'Shipper')
    expect(screen.getByRole('heading', { level: 1, name: 'REF-001' })).toBeInTheDocument()
  })

  it('shows not-found when a shipper opens another owner shipment', async () => {
    await renderAt('/shipments/shp-002', 'Shipper')
    expect(screen.getByRole('heading', { name: 'Shipment not found' })).toBeInTheDocument()
  })

  it('shows newly simulated events at the top', async () => {
    await demoTracking.advanceTime(100)
    await renderAt('/shipments/shp-002')
    expect(timeline()[0]).toBe('In transit')
  })
})

describe('ShipmentDetailPage exceptions', () => {
  it('highlights a raised exception on the timeline', async () => {
    await demoTracking.advanceTime(120) // move the demo clock past the seeded shipment's latest event
    await demoTracking.raiseException('shp-003', 'customs_hold')
    await renderAt('/shipments/shp-003')
    const items = within(screen.getByRole('heading', { level: 2, name: 'Timeline' }).parentElement!.querySelector('ol')!).getAllByRole('listitem')
    expect(items[0]).toHaveClass('timeline-exception')
    expect(items[0].querySelector('.badge')).toHaveTextContent('Customs hold')
    expect(items.slice(1).some((li) => li.classList.contains('timeline-exception'))).toBe(false)
  })
})
