import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SESSION_KEY, SessionProvider } from '../auth'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

async function submit(email: string, password: string) {
  if (email) await userEvent.type(screen.getByLabelText('Email'), email)
  if (password) await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

beforeEach(() => window.sessionStorage.clear())

describe('SignIn', () => {
  it.each([
    ['shipper@demo.test', 'demo-shipper', 'Sam Shipper (Shipper)'],
    ['dispatcher@demo.test', 'demo-dispatcher', 'Dana Dispatcher (Dispatcher)'],
  ])('signs in %s and lands on Bookings', async (email, password, label) => {
    renderAt('/signin')
    await submit(email, password)
    expect(screen.getByRole('heading', { name: 'Bookings' })).toBeInTheDocument()
    expect(screen.getByTestId('current-user')).toHaveTextContent(label)
    expect(window.sessionStorage.getItem(SESSION_KEY)).not.toBeNull()
  })

  it('shows an identical generic error for every failure kind', async () => {
    const messages: string[] = []
    for (const [email, password] of [
      ['shipper@demo.test', 'wrong'],
      ['nobody@demo.test', 'demo-shipper'],
      ['', ''],
    ]) {
      const { unmount } = renderAt('/signin')
      await submit(email, password)
      const alert = screen.getByRole('alert')
      messages.push(alert.textContent ?? '')
      expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
      unmount()
    }
    expect(new Set(messages)).toEqual(new Set(['Invalid email or password']))
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('keeps the email and clears the password after a failure', async () => {
    renderAt('/signin')
    await submit('shipper@demo.test', 'wrong')
    expect(screen.getByLabelText('Email')).toHaveValue('shipper@demo.test')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('signs out, clears the session and returns to sign-in', async () => {
    renderAt('/signin')
    await submit('shipper@demo.test', 'demo-shipper')
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByTestId('current-user')).not.toBeInTheDocument()
    expect(window.sessionStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('redirects protected deep links to /signin when signed out', () => {
    renderAt('/shipments')
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('restores the session on reload', () => {
    window.sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ username: 'shipper@demo.test', displayName: 'Sam Shipper', role: 'Shipper' }),
    )
    renderAt('/shipments')
    expect(screen.getByRole('heading', { name: 'Shipments' })).toBeInTheDocument()
  })
})
