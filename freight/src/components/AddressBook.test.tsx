import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider, SESSION_KEY } from '../auth'
import { resetDemoData } from '../mock'
import { AddressPicker } from './AddressPicker'

function signIn(username: string, displayName: string, role: string) {
  window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username, displayName, role }))
}

function renderAt(path = '/addresses') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  resetDemoData()
  window.sessionStorage.clear()
  signIn('shipper@demo.test', 'Sam Shipper', 'Shipper')
})

async function fill(label: string, value: string) {
  const input = screen.getByLabelText(label)
  await userEvent.clear(input)
  await userEvent.type(input, value)
}

async function fillForm(over: Record<string, string> = {}) {
  const v = { Label: 'Leeds dock', Name: 'Acme Ltd', Street: '5 Dock St', City: 'Leeds', 'Postal code': 'LS1 4AB', Country: 'GB', ...over }
  for (const [k, val] of Object.entries(v)) await fill(k, val)
}

describe('Address book page', () => {
  it('renders banner, nav link and only the signed-in user’s addresses', async () => {
    renderAt()
    expect(screen.getByRole('status')).toHaveTextContent('Simulation')
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Address book' })).toHaveAttribute('href', '/addresses')
    expect(await screen.findByText('Rotterdam depot')).toBeInTheDocument()
    expect(screen.getByText('Hamburg warehouse')).toBeInTheDocument()
    expect(screen.queryByText('Antwerp yard')).not.toBeInTheDocument()
  })

  it('shows a different list for the other user', async () => {
    signIn('dispatcher@demo.test', 'Dana Dispatcher', 'Dispatcher')
    renderAt()
    expect(await screen.findByText('Antwerp yard')).toBeInTheDocument()
    expect(screen.queryByText('Rotterdam depot')).not.toBeInTheDocument()
  })

  it('creates an address', async () => {
    renderAt()
    await screen.findByText('Rotterdam depot')
    await userEvent.click(screen.getByRole('button', { name: 'Add address' }))
    await fillForm()
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Leeds dock')).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })

  it('shows an inline error for an invalid postal code and adds nothing', async () => {
    renderAt()
    await screen.findByText('Rotterdam depot')
    await userEvent.click(screen.getByRole('button', { name: 'Add address' }))
    await fillForm({ 'Postal code': '12$45' })
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('postalCode is invalid')
    expect(screen.queryByText('Leeds dock')).not.toBeInTheDocument()
    expect(within(screen.getByRole('main')).getAllByRole('listitem')).toHaveLength(2)
  })

  it('edits an address and persists it', async () => {
    renderAt()
    const row = (await screen.findByText('Rotterdam depot')).closest('li') as HTMLElement
    await userEvent.click(within(row).getByRole('button', { name: 'Edit' }))
    await fill('Label', 'Rotterdam main')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByText('Rotterdam main')).toBeInTheDocument()
    expect(screen.queryByText('Rotterdam depot')).not.toBeInTheDocument()
  })

  it('rejects an edit that blanks a required field', async () => {
    renderAt()
    const row = (await screen.findByText('Rotterdam depot')).closest('li') as HTMLElement
    await userEvent.click(within(row).getByRole('button', { name: 'Edit' }))
    await fill('Street', ' ')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('street is required')
  })

  it('requires confirmation to delete; Cancel keeps the row', async () => {
    renderAt()
    const row = (await screen.findByText('Rotterdam depot')).closest('li') as HTMLElement
    await userEvent.click(within(row).getByRole('button', { name: 'Delete' }))
    const dialog = screen.getByRole('dialog', { name: 'Confirm delete' })
    expect(screen.getByText('Rotterdam depot')).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByText('Rotterdam depot')).toBeInTheDocument()
  })

  it('removes the row on Confirm delete', async () => {
    renderAt()
    const row = (await screen.findByText('Rotterdam depot')).closest('li') as HTMLElement
    await userEvent.click(within(row).getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirm delete' }))
    await waitFor(() => expect(screen.queryByText('Rotterdam depot')).not.toBeInTheDocument())
    expect(screen.getByText('Hamburg warehouse')).toBeInTheDocument()
  })

  it('has a Use action', async () => {
    renderAt()
    const row = (await screen.findByText('Rotterdam depot')).closest('li') as HTMLElement
    await userEvent.click(within(row).getByRole('button', { name: 'Use' }))
    expect(screen.getByText('Selected for quote/booking: Rotterdam depot')).toBeInTheDocument()
  })
})

describe('AddressPicker', () => {
  function renderPicker(onSelect = vi.fn(), kind?: 'pickup' | 'consignee') {
    render(
      <SessionProvider>
        <AddressPicker kind={kind} onSelect={onSelect} />
      </SessionProvider>,
    )
    return onSelect
  }

  it('lists only the current user’s addresses and reports the choice', async () => {
    const onSelect = renderPicker()
    await screen.findByRole('option', { name: 'Rotterdam depot' })
    expect(screen.queryByRole('option', { name: 'Antwerp yard' })).not.toBeInTheDocument()
    await userEvent.selectOptions(screen.getByLabelText('Saved address'), 'Hamburg warehouse')
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ label: 'Hamburg warehouse', ownerId: 'shipper@demo.test' }))
  })

  it('filters by kind', async () => {
    renderPicker(vi.fn(), 'pickup')
    await screen.findByRole('option', { name: 'Rotterdam depot' })
    expect(screen.queryByRole('option', { name: 'Hamburg warehouse' })).not.toBeInTheDocument()
  })
})
