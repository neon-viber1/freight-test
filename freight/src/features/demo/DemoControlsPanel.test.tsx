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
  render(<DemoControlsPanel tracking={tracking} clock={clock} onReset={onReset} />)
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
