import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../../App'
import { SessionProvider } from '../../auth'
import { mockBookingRepository, mockShipmentRepository, resetDemoData } from '../../mock'

function renderApp(path = '/quotes') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider><App /></SessionProvider>
    </MemoryRouter>,
  )
}

// Fixed future dates; the system clock is real, so use a date far ahead.
const fmt = (d: Date) => d.toISOString().slice(0, 16)
const start = new Date(Date.now() + 5 * 86400000)
const end = new Date(start.getTime() + 3 * 3600000)

async function quoteAndBook(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(screen.getByLabelText('Origin'), 'Rotterdam')
  await user.selectOptions(screen.getByLabelText('Destination'), 'Hamburg')
  await user.type(screen.getByLabelText('Ready date'), fmt(start).slice(0, 10))
  for (const l of ['Length (cm)', 'Width (cm)', 'Height (cm)', 'Weight (kg)']) {
    await user.type(screen.getByLabelText(`${l} (package 1)`), '10')
  }
  await user.click(screen.getByRole('button', { name: 'Get quotes' }))
  await user.click(screen.getByRole('button', { name: 'Book this quote (Standard)' }))
}

beforeEach(() => {
  window.sessionStorage.clear()
  window.sessionStorage.setItem(
    'freight.session',
    JSON.stringify({ username: 'shipper@demo.test', displayName: 'Shipper', role: 'Shipper' }),
  )
  resetDemoData()
})
afterAll(() => resetDemoData())

describe('booking flow', () => {
  it('books a quote and shows the confirmation page', async () => {
    const user = userEvent.setup()
    renderApp()
    await quoteAndBook(user)
    expect(screen.getByRole('heading', { level: 1, name: 'Review booking' })).toBeInTheDocument()
    expect(screen.getByText(/Rotterdam to Hamburg · Standard/)).toBeInTheDocument()

    await user.type(screen.getByLabelText('Shipper reference'), 'PO-77')
    await user.type(screen.getByLabelText('Pickup contact name'), 'Ada Example')
    await user.type(screen.getByLabelText('Pickup contact phone or email'), 'ada@example.test')
    await user.type(screen.getByLabelText('Pickup window start'), fmt(start))
    await user.type(screen.getByLabelText('Pickup window end'), fmt(end))
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Booking FRT-000001 confirmed' })).toBeInTheDocument()
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByText(/\(Booked\)/)).toBeInTheDocument()
    expect(screen.getByText('EUR 13.44', { selector: 'dd' })).toBeInTheDocument()
    expect(screen.getByText('PO-77')).toBeInTheDocument()

    const [booking] = await mockBookingRepository.list()
    expect(booking.frozenPrice.total.minor).toBe(1344)
    expect((await mockShipmentRepository.getById(booking.shipmentId))?.status).toBe('booked')
  })

  it('shows an inline error for a missing pickup window and creates nothing', async () => {
    const user = userEvent.setup()
    renderApp()
    await quoteAndBook(user)
    await user.type(screen.getByLabelText('Shipper reference'), 'PO-77')
    await user.type(screen.getByLabelText('Pickup contact name'), 'Ada Example')
    await user.type(screen.getByLabelText('Pickup contact phone or email'), 'ada@example.test')
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Pickup window is required')
    const startInput = screen.getByLabelText('Pickup window start')
    expect(startInput).toHaveFocus()
    expect(startInput).toHaveAccessibleDescription('Pickup window is required')
    expect(screen.getByLabelText('Shipper reference')).toHaveValue('PO-77')
    expect(await mockBookingRepository.list()).toHaveLength(0)
  })

  it('tells the user to go back to Quotes when no quote was selected', () => {
    renderApp('/quotes/book')
    expect(screen.getByRole('link', { name: 'Back to Quotes' })).toBeInTheDocument()
  })

  it('shows not-found for an unknown booking reference', async () => {
    renderApp('/bookings/FRT-999999/confirmation')
    expect(await screen.findByRole('heading', { level: 1, name: 'Booking not found' })).toBeInTheDocument()
  })
})

describe('booking confirmation ownership', () => {
  const signIn = (username: string, role: 'Shipper' | 'Dispatcher') =>
    window.sessionStorage.setItem('freight.session', JSON.stringify({ username, displayName: username, role }))
  const seed = () =>
    mockBookingRepository.create({
      shipmentId: 'shp-x',
      shipperReference: 'PO-1',
      pickupContact: { name: 'Ada', phoneOrEmail: 'ada@example.test' },
      pickupWindow: { start: start.toISOString(), end: end.toISOString() },
      frozenPrice: { lines: [], total: { minor: 100, currency: 'EUR' } },
      origin: 'Rotterdam',
      destination: 'Hamburg',
      serviceLevel: 'Standard',
      ownerUsername: 'shipper@demo.test',
    })

  it('shows the booking to its owner', async () => {
    await seed()
    renderApp('/bookings/FRT-000001/confirmation')
    expect(await screen.findByRole('heading', { level: 1, name: 'Booking FRT-000001 confirmed' })).toBeInTheDocument()
  })

  it('shows not-found to a different Shipper', async () => {
    await seed()
    signIn('other@demo.test', 'Shipper')
    renderApp('/bookings/FRT-000001/confirmation')
    expect(await screen.findByRole('heading', { level: 1, name: 'Booking not found' })).toBeInTheDocument()
    expect(screen.queryByText('Ada (ada@example.test)')).not.toBeInTheDocument()
  })

  it('lets a Dispatcher see any booking', async () => {
    await seed()
    signIn('dispatcher@demo.test', 'Dispatcher')
    renderApp('/bookings/FRT-000001/confirmation')
    expect(await screen.findByRole('heading', { level: 1, name: 'Booking FRT-000001 confirmed' })).toBeInTheDocument()
  })
})
