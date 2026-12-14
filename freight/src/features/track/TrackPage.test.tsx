import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../../App'
import { SessionProvider } from '../../auth'
import { createMockShipmentRepository, customers, shipments } from '../../mock'
import { createSimulatedClock } from '../../tracking/clock'
import { createTrackingSimulator } from '../../tracking/trackingSimulator'
import { MALFORMED_MESSAGE, NOT_FOUND_MESSAGE, TrackPage } from './TrackPage'

function setup() {
  const clock = createSimulatedClock()
  const repository = createMockShipmentRepository()
  const tracking = createTrackingSimulator({ clock, repository })
  render(
    <MemoryRouter initialEntries={['/track']}>
      <TrackPage repository={repository} tracking={tracking} />
    </MemoryRouter>,
  )
  return { tracking }
}

async function lookup(value: string) {
  const input = screen.getByLabelText('Tracking number')
  await userEvent.clear(input)
  await userEvent.type(input, value)
  await userEvent.click(screen.getByRole('button', { name: 'Track' }))
}

beforeEach(() => window.sessionStorage.clear())

describe('TrackPage', () => {
  it('shows status, last location and timeline, without personal data', async () => {
    setup()
    const s = shipments[6] // REF-007, delivered
    const consignee = customers.find((c) => c.id === s.customerId)!
    await lookup(s.reference)
    expect(await screen.findByTestId('track-status')).toHaveTextContent('Delivered')
    expect(screen.getByTestId('track-location')).toHaveTextContent(s.destination)
    const items = within(screen.getByRole('list', { name: 'Timeline' })).getAllByRole('listitem')
    expect(items).toHaveLength(7)
    expect(items[0]).toHaveTextContent('Booked')
    expect(items[6]).toHaveTextContent('Delivered')
    const text = document.body.textContent ?? ''
    expect(text).not.toContain(consignee.name)
    expect(text).not.toContain(s.customerId!)
  })

  it('shows distinct messages for malformed and unknown numbers and no shipment data', async () => {
    setup()
    await lookup('abc')
    expect(await screen.findByRole('alert')).toHaveTextContent(MALFORMED_MESSAGE)
    expect(screen.queryByTestId('track-status')).not.toBeInTheDocument()
    await lookup('REF-999')
    expect(await screen.findByText(NOT_FOUND_MESSAGE)).toBeInTheDocument()
    expect(screen.queryByText(MALFORMED_MESSAGE)).not.toBeInTheDocument()
    expect(screen.queryByTestId('track-status')).not.toBeInTheDocument()
  })

  it('grows the timeline after the simulated clock advances, ending at Delivered', async () => {
    const { tracking } = setup()
    const s = shipments[1] // REF-002, booked
    await lookup(s.reference)
    expect(await screen.findAllByRole('listitem')).toHaveLength(1)
    await tracking.advanceTime(90)
    await lookup(s.reference)
    await screen.findByText(/In transit/, { selector: 'li' })
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(1)
    await tracking.advanceTime(100)
    await lookup(s.reference)
    const items = await screen.findAllByRole('listitem')
    expect(items).toHaveLength(7)
    expect(items[6]).toHaveTextContent('Delivered')
    expect(screen.getByTestId('track-status')).toHaveTextContent('Delivered')
  })

  it('works signed out through the app routes, with banner and nav', async () => {
    render(
      <MemoryRouter initialEntries={['/track']}>
        <SessionProvider>
          <App />
        </SessionProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Track a shipment' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Simulation')
    expect(screen.getByRole('link', { name: 'Track a shipment' })).toHaveAttribute('href', '/track')
    await lookup('REF-003')
    expect(await screen.findByTestId('track-status')).toHaveTextContent('In transit')
  })

  it('still redirects signed-out visits to protected routes to sign-in', () => {
    render(
      <MemoryRouter initialEntries={['/tracking']}>
        <SessionProvider>
          <App />
        </SessionProvider>
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })
})
