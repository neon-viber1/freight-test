import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from './App'
import { SessionProvider } from './auth'

function renderAt(path: string, role: 'Shipper' | 'Dispatcher' = 'Dispatcher') {
  window.sessionStorage.clear()
  window.sessionStorage.setItem(
    'freight.session',
    JSON.stringify({ username: `${role.toLowerCase()}@demo.test`, displayName: 'Demo', role }),
  )
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

const ROUTES = ['/quotes', '/bookings', '/shipments', '/tracking', '/dashboard', '/addresses', '/rates', '/track']

describe('accessibility audit', () => {
  it.each(ROUTES)('%s exposes landmarks, one h1 and named form controls', async (path) => {
    renderAt(path)
    expect(await screen.findByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    const controls = [
      ...screen.queryAllByRole('textbox'),
      ...screen.queryAllByRole('combobox'),
      ...screen.queryAllByRole('spinbutton'),
      ...screen.queryAllByRole('searchbox'),
    ]
    for (const c of controls) expect(c).toHaveAccessibleName(/\S/)
  })

  async function expectInvalid(control: HTMLElement, text: RegExp | string) {
    expect(control).toHaveAttribute('aria-invalid', 'true')
    const alert = await screen.findByRole('alert', { name: '' }).catch(() => null)
    expect(alert ?? screen.getAllByRole('alert')[0]).toBeInTheDocument()
    expect(control).toHaveAccessibleDescription(text)
  }

  it('quote form: invalid submit marks fields and announces errors', async () => {
    renderAt('/quotes')
    await userEvent.click(screen.getByRole('button', { name: 'Get quotes' }))
    const origin = screen.getByRole('combobox', { name: 'Origin' })
    expect(origin).toHaveAttribute('aria-invalid', 'true')
    expect(origin).toHaveAccessibleDescription(/\S/)
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
  })

  it('track page: malformed number is announced and tied to the input', async () => {
    renderAt('/track')
    await userEvent.type(screen.getByRole('textbox', { name: 'Tracking number' }), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Track' }))
    await expectInvalid(screen.getByRole('textbox', { name: 'Tracking number' }), /valid tracking number/)
  })

  it('sign in: generic error is announced and tied to both inputs', async () => {
    window.sessionStorage.clear()
    render(
      <MemoryRouter initialEntries={['/signin']}>
        <SessionProvider>
          <App />
        </SessionProvider>
      </MemoryRouter>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password')
    await expectInvalid(screen.getByRole('textbox', { name: 'Email' }), 'Invalid email or password')
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Invalid email or password')
  })

  it('address book: invalid postal code is described and focus moves to first invalid field', async () => {
    renderAt('/addresses')
    await userEvent.click(screen.getByRole('button', { name: 'Add address' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    const form = screen.getByRole('form', { name: 'New address' })
    const label = within(form).getByRole('textbox', { name: /^Label/ })
    await expectInvalid(label, /Label/)
    await screen.findAllByRole('alert')
    expect(label).toHaveFocus()
    const postal = within(form).getByRole('textbox', { name: /^Postal code/ })
    expect(postal).toHaveAttribute('aria-invalid', 'true')
    expect(postal).toHaveAccessibleDescription(/Postal code/)
  })

  it('rate card: negative value is announced', async () => {
    renderAt('/rates')
    const inputs = await screen.findAllByRole('textbox')
    await userEvent.clear(inputs[0])
    await userEvent.type(inputs[0], '-1')
    await userEvent.click(screen.getByRole('button', { name: /save/i }))
    await expectInvalid(inputs[0], /\S/)
  })
})
