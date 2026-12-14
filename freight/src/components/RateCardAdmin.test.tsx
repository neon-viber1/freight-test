import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'
import { quote } from '../domain/quote'
import { rateCardStore } from '../mock/rateCardStore'

const RATE = 'Rotterdam – Hamburg Standard rate (EUR/kg)'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

function signInAs(role: 'Shipper' | 'Dispatcher' | null) {
  window.sessionStorage.clear()
  if (role)
    window.sessionStorage.setItem(
      'freight.session',
      JSON.stringify({ username: `${role.toLowerCase()}@demo.test`, displayName: 'Demo', role }),
    )
}

const standardTotal = () => {
  const r = quote(
    {
      origin: 'Rotterdam',
      destination: 'Hamburg',
      serviceLevel: 'Standard',
      packages: [{ lengthCm: 10, widthCm: 10, heightCm: 10, weightKg: 10 }],
    },
    rateCardStore.get(),
  )
  if (!r.ok) throw new Error('quote failed')
  return r.quote
}

beforeEach(() => rateCardStore.reset())

describe('access', () => {
  it('shows the page and nav link to Dispatchers', () => {
    signInAs('Dispatcher')
    renderAt('/rates')
    expect(screen.getByRole('heading', { name: 'Rate card' })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Rate card' })).toHaveAttribute('href', '/rates')
    expect(screen.getByLabelText(RATE)).toHaveValue('1.20')
    expect(screen.getByLabelText('Fuel surcharge (%)')).toHaveValue('12')
  })

  it('denies Shippers and hides the nav link', () => {
    signInAs('Shipper')
    renderAt('/rates')
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Only Dispatchers can access this page')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Rate card' })).not.toBeInTheDocument()
  })

  it('redirects signed-out users to sign in', () => {
    signInAs(null)
    renderAt('/rates')
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Rate card' })).not.toBeInTheDocument()
  })
})

describe('editing', () => {
  beforeEach(() => {
    signInAs('Dispatcher')
    renderAt('/rates')
  })

  it.each([
    ['-1', 'must not be negative'],
    ['abc', 'must be a number'],
    ['', 'is required'],
    ['0', 'must be greater than 0'],
    ['1e3', 'must be a number'],
    ['1.234', 'at most 2 decimal places'],
  ])('rejects base rate %j inline and saves nothing', async (value, message) => {
    const before = rateCardStore.get()
    const input = screen.getByLabelText(RATE)
    await userEvent.clear(input)
    if (value) await userEvent.type(input, value)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent(`${RATE} ${message}`)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription(`${RATE} ${message}`)
    expect(rateCardStore.get()).toEqual(before)
    expect(screen.queryByText('Rate card saved')).not.toBeInTheDocument()
  })

  it.each([
    ['-5', 'must not be negative'],
    ['101', 'must be at most 100'],
    ['abc', 'must be a number'],
  ])('rejects fuel percent %j inline and saves nothing', async (value, message) => {
    const before = rateCardStore.get()
    const input = screen.getByLabelText('Fuel surcharge (%)')
    await userEvent.clear(input)
    await userEvent.type(input, value)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent(`Fuel surcharge (%) ${message}`)
    expect(rateCardStore.get()).toEqual(before)
  })

  it('does not save valid edits when another field is invalid', async () => {
    await userEvent.clear(screen.getByLabelText(RATE))
    await userEvent.type(screen.getByLabelText(RATE), '2.00')
    await userEvent.clear(screen.getByLabelText('Fuel surcharge (%)'))
    await userEvent.type(screen.getByLabelText('Fuel surcharge (%)'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(standardTotal().total.minor).toBe(1344)
  })

  it('saved edits change quotes immediately; reset restores seed', async () => {
    expect(standardTotal().total.minor).toBe(1344)
    const rate = screen.getByLabelText(RATE)
    await userEvent.clear(rate)
    await userEvent.type(rate, '2.00')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Rate card saved')).toBeInTheDocument()
    expect(standardTotal().total.minor).toBe(2240)

    const fuel = screen.getByLabelText('Fuel surcharge (%)')
    await userEvent.clear(fuel)
    await userEvent.type(fuel, '20')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(standardTotal().lines.find((l) => l.code === 'fuel')?.amount.minor).toBe(400)

    await userEvent.click(screen.getByRole('button', { name: 'Reset to seed' }))
    expect(screen.getByText('Rate card reset to seed values')).toBeInTheDocument()
    expect(standardTotal().total.minor).toBe(1344)
    expect(screen.getByLabelText(RATE)).toHaveValue('1.20')
    expect(screen.getByLabelText('Fuel surcharge (%)')).toHaveValue('12')
  })

  it('fuel edit alone on seed rates gives fuel 240 / total 1440', async () => {
    const fuel = screen.getByLabelText('Fuel surcharge (%)')
    await userEvent.clear(fuel)
    await userEvent.type(fuel, '20')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(standardTotal().lines.find((l) => l.code === 'fuel')?.amount.minor).toBe(240)
    expect(standardTotal().total.minor).toBe(1440)
  })
})
