/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../App'
import { SessionProvider } from '../auth'

const LINKS: Record<string, string> = {
  Quotes: '/quotes',
  Bookings: '/bookings',
  Shipments: '/shipments',
  Tracking: '/tracking',
  Dashboard: '/dashboard',
  'Address book': '/addresses',
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  window.sessionStorage.clear()
  window.sessionStorage.setItem(
    'freight.session',
    JSON.stringify({ username: 'shipper@demo.test', displayName: 'Sam Shipper', role: 'Shipper' }),
  )
})

describe('Shell', () => {
  it('keeps the banner and navigation on /signin when signed out', () => {
    window.sessionStorage.clear()
    renderAt('/signin')
    expect(screen.getByRole('status')).toHaveTextContent('Simulation')
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it.each(['/', '/quotes', '/bookings', '/shipments', '/tracking', '/dashboard', '/addresses', '/nope'])(
    'shows the Simulation banner and navigation at %s',
    (path) => {
      renderAt(path)
      expect(screen.getByRole('status')).toHaveTextContent('Simulation')
      const nav = screen.getByRole('navigation', { name: 'Main' })
      for (const [label, href] of Object.entries(LINKS)) {
        expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', href)
      }
    },
  )

  it('redirects / to Quotes', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Quotes' })).toBeInTheDocument()
  })

  it('shows Not found for unknown paths', () => {
    renderAt('/nope')
    expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument()
  })

  it('keeps the banner while navigating', async () => {
    renderAt('/quotes')
    await userEvent.click(screen.getByRole('link', { name: 'Tracking' }))
    expect(screen.getByRole('heading', { name: 'Tracking' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Simulation')
  })

  it('has a skip link as the first tab stop that focuses main', async () => {
    renderAt('/quotes')
    await userEvent.tab()
    const skip = screen.getByRole('link', { name: 'Skip to main content' })
    expect(skip).toHaveFocus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('main')).toHaveFocus()
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content')
  })

  it('exposes banner, navigation and main landmarks', () => {
    renderAt('/quotes')
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
  })

  it('toggles the menu button with keyboard, closes on Escape, link click', async () => {
    renderAt('/quotes')
    const button = screen.getByRole('button', { name: 'Menu' })
    expect(button).toHaveAttribute('aria-controls', 'main-nav')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    button.focus()
    await userEvent.keyboard('{Enter}')
    expect(button).toHaveAttribute('aria-expanded', 'true')
    await userEvent.keyboard(' ')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveAttribute('data-open', 'true')
    await userEvent.tab()
    await userEvent.keyboard('{Escape}')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(button).toHaveFocus()
    await userEvent.click(button)
    await userEvent.click(screen.getByRole('link', { name: 'Tracking' }))
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('collapses the navigation below 640px in the stylesheet', () => {
    const css = readFileSync('src/styles.css', 'utf8')
    expect(css).toMatch(/@media \(max-width: 639px\)[\s\S]*\.nav-toggle \{ display: inline-block; \}/)
    expect(css).toMatch(/:focus-visible/)
  })
})
