import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SessionProvider } from '../../auth'
import { createMockBookingRepository, createMockShipmentRepository } from '../../mock'
import { ShipmentDetailPage } from '../../shipments/ShipmentDetailPage'
import { ShipmentsPage } from '../../shipments/ShipmentsPage'
import { CUTOFF_MS, REASON_CUTOFF } from './cutoff'

const P = Date.parse('2026-03-10T12:00:00.000Z')

async function renderDetail(nowMs: number) {
  const clock = { now: () => new Date(nowMs) }
  const shipments = createMockShipmentRepository({ clock })
  const bookings = createMockBookingRepository({ clock })
  const shipment = await shipments.create({ reference: 'PO-1', origin: 'Rotterdam', destination: 'Hamburg', status: 'booked', ownerUsername: 'shipper@demo.test' })
  await bookings.create({
    shipmentId: shipment.id, shipperReference: 'PO-1', ownerUsername: 'shipper@demo.test',
    pickupContact: { name: 'Ada', phoneOrEmail: 'ada@example.test' },
    pickupWindow: { start: new Date(P).toISOString(), end: new Date(P + 3_600_000).toISOString() },
    frozenPrice: { lines: [], total: { minor: 1344, currency: 'EUR' } },
    origin: 'Rotterdam', destination: 'Hamburg', serviceLevel: 'Standard',
    goodsDeclaration: { category: 'Electronics', hsCode: '847130', declaredValue: 1000, currency: 'EUR' },
  })
  window.sessionStorage.setItem('freight.session', JSON.stringify({ username: 'shipper@demo.test', displayName: 'S', role: 'Shipper' }))
  render(
    <MemoryRouter initialEntries={[`/shipments/${shipment.id}`]}>
      <SessionProvider>
        <Routes>
          <Route path="/shipments/:id" element={<ShipmentDetailPage clock={clock} shipments={shipments} bookings={bookings} />} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 2, name: 'Booking' })
  return { shipments, shipment }
}

beforeEach(() => window.sessionStorage.clear())

describe('booking actions on the shipment detail page', () => {
  it('enables edit and cancel more than 4 hours before pickup', async () => {
    await renderDetail(P - CUTOFF_MS - 1)
    expect(screen.getByRole('button', { name: 'Edit booking' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeEnabled()
    expect(screen.queryByText(REASON_CUTOFF)).not.toBeInTheDocument()
  })

  it('disables both at exactly 4 hours and shows the reason', async () => {
    await renderDetail(P - CUTOFF_MS)
    expect(screen.getByRole('button', { name: 'Edit booking' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeDisabled()
    expect(screen.getByText(REASON_CUTOFF)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toHaveAccessibleDescription(REASON_CUTOFF)
  })

  it('shows an inline error for a short reason, then the cancelled status and reason', async () => {
    const user = userEvent.setup()
    const { shipments, shipment } = await renderDetail(P - CUTOFF_MS - 1)
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }))
    await user.type(screen.getByLabelText('Cancellation reason'), 'abcd')
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))
    expect(await screen.findByText('Cancellation reason must be at least 5 characters.')).toBeInTheDocument()
    expect((await shipments.getById(shipment.id))!.status).toBe('booked')

    await user.type(screen.getByLabelText('Cancellation reason'), 'e')
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))
    expect(await screen.findByText('Reason: abcde')).toBeInTheDocument()
    const section = screen.getByRole('heading', { level: 2, name: 'Booking' }).parentElement!
    expect(within(section).getByText('Cancelled', { selector: '.badge' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit booking' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel booking' })).toBeDisabled()
    expect(screen.getByText('Booking is cancelled and can no longer be changed.')).toBeVisible()
  })

  it('edits pickup contact and window', async () => {
    const user = userEvent.setup()
    await renderDetail(P - CUTOFF_MS - 1)
    await user.click(screen.getByRole('button', { name: 'Edit booking' }))
    const name = screen.getByLabelText('Pickup contact name')
    await user.clear(name)
    await user.type(name, 'Bob')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText(/Bob \(ada@example.test\)/)).toBeInTheDocument()
  })

  it('shows inline errors when the pickup window is cleared', async () => {
    const user = userEvent.setup()
    await renderDetail(P - CUTOFF_MS - 1)
    await user.click(screen.getByRole('button', { name: 'Edit booking' }))
    await user.clear(screen.getByLabelText('Pickup window start'))
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Pickup window is required')).toBeInTheDocument()
  })
})

describe('cancelled shipments stay in the list', () => {
  it('lists a cancelled shipment', async () => {
    window.sessionStorage.setItem('freight.session', JSON.stringify({ username: 'dispatcher@demo.test', displayName: 'D', role: 'Dispatcher' }))
    render(<MemoryRouter initialEntries={['/shipments?status=cancelled']}><SessionProvider><ShipmentsPage /></SessionProvider></MemoryRouter>)
    expect(await screen.findByText('REF-009')).toBeInTheDocument()
  })
})
