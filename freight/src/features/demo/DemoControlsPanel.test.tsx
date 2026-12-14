import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMockShipmentRepository } from '../../mock'
import { createSimulatedClock } from '../../tracking/clock'
import { createTrackingSimulator } from '../../tracking/trackingSimulator'
import { DemoControlsPanel } from './DemoControlsPanel'

function setup() {
  const clock = createSimulatedClock()
  const repository = createMockShipmentRepository()
  const tracking = createTrackingSimulator({ clock, repository })
  const onReset = vi.fn(() => {
    repository.resetDemoData()
    tracking.reset()
  })
  render(<DemoControlsPanel tracking={tracking} clock={clock} onReset={onReset} repository={repository} />)
  return { tracking, onReset, clock }
}

describe('DemoControlsPanel', () => {
  it('advances 24 hours (default), then again, appending events and showing feedback', async () => {
    const { tracking } = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Advance time' }))
    expect(await screen.findByText('No change')).toBeInTheDocument() // nothing is due in the first 24h
    const before = (await tracking.getAllEvents()).length
    await userEvent.click(screen.getByRole('button', { name: 'Advance time' }))
    const after = (await tracking.getAllEvents()).length
    expect(after).toBeGreaterThan(before)
    expect(await screen.findByText(`${after - before} tracking events added`)).toBeInTheDocument()
    expect(screen.getByText('Simulated time: 2026-01-03T00:00:00.000Z')).toBeInTheDocument()
  })

  it('shows "No change" when nothing became due', async () => {
    setup()
    const input = screen.getByLabelText('Hours to advance')
    await userEvent.clear(input)
    await userEvent.type(input, '1')
    await userEvent.click(screen.getByRole('button', { name: 'Advance time' }))
    expect(await screen.findByText('No change')).toBeInTheDocument()
  })

  it('resets data back to the seed state', async () => {
    const { tracking, onReset } = setup()
    const seed = await tracking.getAllEvents()
    await userEvent.click(screen.getByRole('button', { name: 'Advance time' }))
    await userEvent.click(screen.getByRole('button', { name: 'Reset data' }))
    expect(onReset).toHaveBeenCalledOnce()
    expect(await tracking.getAllEvents()).toEqual(seed)
    expect(await screen.findByText('Demo data reset')).toBeInTheDocument()
    expect(screen.getByText('Simulated time: 2026-01-01T00:00:00.000Z')).toBeInTheDocument()
  })

  it.each(['0', '-5', ''])('shows an error and disables Advance for hours %j', async (value) => {
    setup()
    const input = screen.getByLabelText('Hours to advance')
    await userEvent.clear(input)
    if (value) await userEvent.type(input, value)
    expect(screen.getByRole('alert')).toHaveTextContent('greater than 0')
    expect(screen.getByRole('button', { name: 'Advance time' })).toBeDisabled()
  })
})

describe('DemoControlsPanel raise exception', () => {
  it('raises the chosen exception on the chosen shipment', async () => {
    const { tracking } = setup()
    await screen.findByRole('option', { name: 'REF-003' })
    await userEvent.selectOptions(screen.getByLabelText('Shipment'), 'REF-003')
    await userEvent.selectOptions(screen.getByLabelText('Exception type'), 'Customs hold')
    await userEvent.click(screen.getByRole('button', { name: 'Raise exception' }))
    expect(await screen.findByText('Customs hold raised on REF-003')).toBeInTheDocument()
    expect((await tracking.getTrackingEvents('REF-003')).map((e) => e.status)).toContain('customs_hold')
  })

  it('reports a no-op for a delivered shipment', async () => {
    setup()
    await screen.findByRole('option', { name: 'REF-007' })
    await userEvent.selectOptions(screen.getByLabelText('Shipment'), 'REF-007')
    await userEvent.click(screen.getByRole('button', { name: 'Raise exception' }))
    expect(await screen.findByText(/Exception not raised/)).toBeInTheDocument()
  })
})
