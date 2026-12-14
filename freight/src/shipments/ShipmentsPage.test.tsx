import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'
import { resetDemoData } from '../mock'

function Loc() {
  const l = useLocation()
  return <output data-testid="loc">{l.pathname + l.search}</output>
}

async function renderAt(path: string, role: 'Shipper' | 'Dispatcher' = 'Dispatcher') {
  const username = role === 'Shipper' ? 'shipper@demo.test' : 'dispatcher@demo.test'
  window.sessionStorage.setItem('freight.session', JSON.stringify({ username, displayName: 'X', role }))
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
        <Loc />
      </SessionProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('table').catch(() => screen.findByText('No shipments match your filters.'))
}

const loc = () => screen.getByTestId('loc').textContent
const bodyRefs = () =>
  screen.queryAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0].textContent)

beforeEach(() => {
  window.sessionStorage.clear()
  resetDemoData()
})

describe('ShipmentsPage', () => {
  it('renders heading, columns and 10 rows for a dispatcher', async () => {
    await renderAt('/shipments')
    expect(screen.getByRole('heading', { name: 'Shipments' })).toBeInTheDocument()
    for (const c of ['Reference', 'Route', 'Service', 'Status', 'ETA']) {
      expect(screen.getByRole('columnheader', { name: c })).toBeInTheDocument()
    }
    expect(bodyRefs()).toHaveLength(10)
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
  })

  it('filters by status chip and reflects it in the URL', async () => {
    await renderAt('/shipments')
    await userEvent.click(screen.getByRole('button', { name: 'delayed' }))
    expect(screen.getByRole('button', { name: 'delayed' })).toHaveAttribute('aria-pressed', 'true')
    expect(bodyRefs()).toEqual(['REF-006', 'REF-014'])
    expect(loc()).toBe('/shipments?status=delayed')
    await userEvent.click(screen.getByRole('button', { name: 'delayed' }))
    expect(loc()).toBe('/shipments')
  })

  it('searches by reference or consignee and updates ?q=', async () => {
    await renderAt('/shipments')
    await userEvent.type(screen.getByLabelText('Search reference or consignee'), 'SAMPLE')
    expect(loc()).toBe('/shipments?q=SAMPLE')
    expect(bodyRefs()).toEqual(['REF-003', 'REF-006', 'REF-009', 'REF-012', 'REF-015'])
  })

  it('sorts by clicking headers and toggles direction', async () => {
    await renderAt('/shipments')
    const th = screen.getByRole('columnheader', { name: 'Reference' })
    expect(th).toHaveAttribute('aria-sort', 'ascending')
    await userEvent.click(within(th).getByRole('button'))
    expect(th).toHaveAttribute('aria-sort', 'descending')
    expect(loc()).toBe('/shipments?dir=desc')
    expect(bodyRefs()[0]).toBe('REF-015')
    await userEvent.click(within(screen.getByRole('columnheader', { name: 'ETA' })).getByRole('button'))
    expect(loc()).toBe('/shipments?sort=eta')
    expect(screen.getByRole('columnheader', { name: 'ETA' })).toHaveAttribute('aria-sort', 'ascending')
    expect(th).toHaveAttribute('aria-sort', 'none')
  })

  it('paginates with Next and Previous', async () => {
    await renderAt('/shipments')
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(bodyRefs()).toHaveLength(5)
    expect(loc()).toBe('/shipments?page=2')
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(bodyRefs()).toHaveLength(10)
    expect(loc()).toBe('/shipments')
  })

  it('combines filter, search and sort', async () => {
    await renderAt('/shipments')
    await userEvent.click(screen.getByRole('button', { name: 'in_transit' }))
    await userEvent.type(screen.getByLabelText('Search reference or consignee'), 'ref-0')
    await userEvent.click(within(screen.getByRole('columnheader', { name: 'Reference' })).getByRole('button'))
    expect(bodyRefs()).toEqual(['REF-012', 'REF-004', 'REF-003'])
    expect(loc()).toBe('/shipments?status=in_transit&q=ref-0&dir=desc')
  })

  it('resets to page 1 when the filter changes', async () => {
    await renderAt('/shipments?page=2')
    expect(bodyRefs()).toHaveLength(5)
    await userEvent.click(screen.getByRole('button', { name: 'booked' }))
    expect(loc()).toBe('/shipments?status=booked')
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument()
  })

  it('renders a deep link', async () => {
    await renderAt('/shipments?status=delivered&sort=eta&dir=desc&page=1')
    expect(screen.getByRole('button', { name: 'delivered' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('columnheader', { name: 'ETA' })).toHaveAttribute('aria-sort', 'descending')
    expect(bodyRefs()).toHaveLength(3)
  })

  it('falls back safely on invalid params', async () => {
    await renderAt('/shipments?status=bogus&sort=bogus&page=99')
    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    expect(bodyRefs()).toHaveLength(5)
  })

  it('shows a shipper only their own shipments', async () => {
    await renderAt('/shipments', 'Shipper')
    expect(bodyRefs()).toEqual(['REF-001', 'REF-004', 'REF-007', 'REF-010', 'REF-013'])
    expect(screen.getByText('5 shipments')).toBeInTheDocument()
  })

  it('never reveals other owners to a shipper, even by search', async () => {
    await renderAt('/shipments?q=REF-002', 'Shipper')
    expect(screen.getByText('No shipments match your filters.')).toBeInTheDocument()
    expect(screen.queryByText('REF-002')).not.toBeInTheDocument()
  })

  it('shows an empty state whose reset action restores the default view', async () => {
    await renderAt('/shipments?q=zzz&status=delayed&sort=eta')
    expect(screen.getByText('No shipments match your filters.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }))
    expect(loc()).toBe('/shipments')
    expect(bodyRefs()).toHaveLength(10)
  })
})
