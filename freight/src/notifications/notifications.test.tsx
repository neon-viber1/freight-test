import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'
import { demoNotifications } from './notificationStore'
import { demoTracking, resetDemo } from '../tracking'

async function renderAt(path: string, role: 'Shipper' | 'Dispatcher' = 'Shipper') {
  const username = role === 'Shipper' ? 'shipper@demo.test' : 'dispatcher@demo.test'
  window.sessionStorage.setItem('freight.session', JSON.stringify({ username, displayName: 'X', role }))
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider><App /></SessionProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('link', { name: /^Notifications/ })
}

beforeEach(() => {
  window.sessionStorage.clear()
  resetDemo()
})

const rows = () => screen.queryAllByRole('listitem').filter((li) => li.classList.contains('notification'))

describe('bell and inbox', () => {
  it('shows no badge at zero and a count after raising', async () => {
    await renderAt('/inbox')
    expect(screen.getByRole('link', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.queryByTestId('bell-count')).not.toBeInTheDocument()
    await act(async () => { await demoTracking.raiseException('shp-001', 'delay') })
    expect(screen.getByRole('link', { name: 'Notifications, 1 unread' })).toBeInTheDocument()
    expect(screen.getByTestId('bell-count')).toHaveTextContent('1')
  })

  it('does not count another owner\'s notifications', async () => {
    await demoTracking.raiseException('shp-002', 'delay')
    await renderAt('/inbox', 'Shipper')
    expect(screen.queryByTestId('bell-count')).not.toBeInTheDocument()
    expect(screen.getByText('No notifications.')).toBeInTheDocument()
  })

  it('Mark as read updates the bell; Mark all as read clears the rest', async () => {
    await demoTracking.raiseException('shp-001', 'delay')
    await demoTracking.raiseException('shp-004', 'customs_hold')
    await renderAt('/inbox')
    expect(screen.getByTestId('bell-count')).toHaveTextContent('2')
    expect(rows()[0]).toHaveTextContent('Customs hold on REF-004') // newest first
    await userEvent.click(screen.getAllByRole('button', { name: /^Mark as read/ })[0])
    expect(screen.getByTestId('bell-count')).toHaveTextContent('1')
    await userEvent.click(screen.getByRole('button', { name: 'Mark all as read' }))
    expect(screen.queryByTestId('bell-count')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Mark as read/ })).not.toBeInTheDocument()
  })

  it('filters by type via select and ?type= deep link; invalid falls back to all', async () => {
    await demoTracking.raiseException('shp-001', 'delay')
    await demoTracking.raiseException('shp-004', 'customs_hold')
    await renderAt('/inbox')
    expect(rows()).toHaveLength(2)
    await userEvent.selectOptions(screen.getByLabelText('Filter by type'), 'Customs hold')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('Customs hold on REF-004')
    await userEvent.selectOptions(screen.getByLabelText('Filter by type'), 'Delivery attempt failed')
    expect(screen.getByText('No notifications of this type.')).toBeInTheDocument()
  })

  it('honours ?type=customs_hold', async () => {
    await demoTracking.raiseException('shp-001', 'delay')
    await demoTracking.raiseException('shp-004', 'customs_hold')
    await renderAt('/inbox?type=customs_hold')
    expect(rows()).toHaveLength(1)
    expect(screen.getByLabelText('Filter by type')).toHaveValue('customs_hold')
  })

  it('treats an invalid ?type as All', async () => {
    await demoTracking.raiseException('shp-001', 'delay')
    await renderAt('/inbox?type=bogus')
    expect(rows()).toHaveLength(1)
    expect(screen.getByLabelText('Filter by type')).toHaveValue('')
  })

  it('dispatcher sees only their own notifications; reset clears them', async () => {
    await demoTracking.raiseException('shp-002', 'delay')
    await renderAt('/inbox', 'Dispatcher')
    expect(within(rows()[0]).getByRole('link', { name: 'View shipment' })).toHaveAttribute('href', '/shipments/shp-002')
    expect(demoNotifications.unreadCount('dispatcher@demo.test')).toBe(1)
    resetDemo()
    expect(demoNotifications.unreadCount('dispatcher@demo.test')).toBe(0)
  })
})
