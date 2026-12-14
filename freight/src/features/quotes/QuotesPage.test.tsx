import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { rateCardStore } from '../../mock'
import { QuotesPage } from './QuotesPage'

const clock = { now: () => new Date(2026, 5, 10, 12) }

async function fill(user: ReturnType<typeof userEvent.setup>, o: { origin: string; destination: string; date?: string; weight?: string }) {
  await user.selectOptions(screen.getByLabelText('Origin'), o.origin)
  await user.selectOptions(screen.getByLabelText('Destination'), o.destination)
  await user.type(screen.getByLabelText('Ready date'), o.date ?? '2026-06-15')
  await user.type(screen.getByLabelText('Length (cm) (package 1)'), '10')
  await user.type(screen.getByLabelText('Width (cm) (package 1)'), '10')
  await user.type(screen.getByLabelText('Height (cm) (package 1)'), '10')
  await user.type(screen.getByLabelText('Weight (kg) (package 1)'), o.weight ?? '10')
}

const submit = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('button', { name: 'Get quotes' }))

describe('QuotesPage', () => {
  afterEach(() => rateCardStore.reset())

  it('quotes from the editable rate card store, including the fuel percent label', async () => {
    rateCardStore.setFuelPercent(20)
    const user = userEvent.setup()
    render(<QuotesPage clock={clock} />)
    await fill(user, { origin: 'Rotterdam', destination: 'Hamburg' })
    await submit(user)
    const standard = screen.getByLabelText('Standard quote')
    // 1200 base, 20% fuel = 240.
    expect(standard).toHaveTextContent('Fuel surcharge (20%)EUR 2.40')
    expect(standard).toHaveTextContent('TotalEUR 14.40')
  })

  it('shows three itemized cards sorted by price on a supported lane', async () => {
    const user = userEvent.setup()
    render(<QuotesPage clock={clock} />)
    await fill(user, { origin: 'Rotterdam', destination: 'Hamburg' })
    await submit(user)
    const cards = screen.getAllByRole('listitem').filter((li) => li.classList.contains('quote-card'))
    expect(cards).toHaveLength(3)
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual(['Economy', 'Standard', 'Express'])
    // Standard: 120/kg x 10 kg = 1200 base, 12% fuel = 144, no remote area.
    const standard = cards[1]
    expect(standard).toHaveTextContent('Base' + 'EUR 12.00')
    expect(standard).toHaveTextContent('Fuel surcharge (12%)EUR 1.44')
    expect(standard).toHaveTextContent('Remote-area surchargeEUR 0.00')
    expect(standard).toHaveTextContent('TotalEUR 13.44')
    expect(standard).toHaveTextContent('ETA: 2–4 business days')
  })

  it('shows inline errors and no results for invalid input, and clears earlier results', async () => {
    const user = userEvent.setup()
    render(<QuotesPage clock={clock} />)
    await submit(user)
    expect(screen.getByLabelText('Origin')).toHaveFocus()
    expect(screen.getByLabelText('Origin')).toHaveAccessibleDescription('Select an origin')
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(5)
    expect(screen.queryByLabelText('Standard quote')).not.toBeInTheDocument()

    await fill(user, { origin: 'Rotterdam', destination: 'Hamburg' })
    await submit(user)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)

    await user.clear(screen.getByLabelText('Weight (kg) (package 1)'))
    await user.type(screen.getByLabelText('Weight (kg) (package 1)'), '0')
    await submit(user)
    expect(screen.getByText('weightKg must be greater than 0')).toBeInTheDocument()
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
  })

  it('rejects identical origin and destination and past ready dates', async () => {
    const user = userEvent.setup()
    render(<QuotesPage clock={clock} />)
    await fill(user, { origin: 'Genoa', destination: 'Genoa', date: '2026-06-09' })
    await submit(user)
    expect(screen.getByText('Origin and destination must differ')).toBeInTheDocument()
    expect(screen.getByText('Ready date cannot be in the past')).toBeInTheDocument()
  })

  it('shows a lane message and no cards for an unsupported lane', async () => {
    const user = userEvent.setup()
    render(<QuotesPage clock={clock} />)
    await fill(user, { origin: 'Lisbon', destination: 'Marseille' })
    await submit(user)
    expect(screen.getByRole('alert')).toHaveTextContent('No rates are available for Lisbon to Marseille.')
    expect(screen.queryAllByRole('heading', { level: 3 })).toHaveLength(0)
  })

  it('adds and removes package rows and updates totals', async () => {
    const user = userEvent.setup()
    render(<QuotesPage clock={clock} />)
    const totals = screen.getByTestId('quote-totals')
    expect(screen.getByRole('button', { name: 'Remove package 1' })).toBeDisabled()
    await fill(user, { origin: 'Rotterdam', destination: 'Hamburg', weight: '4' })
    expect(totals).toHaveTextContent('Packages: 1 · Actual weight: 4 kg · Chargeable weight: 4 kg')

    await user.click(screen.getByRole('button', { name: 'Add package' }))
    expect(screen.getAllByRole('group')).toHaveLength(2)
    expect(totals).toHaveTextContent('Packages: 1')
    for (const [label, v] of [['Length (cm)', '10'], ['Width (cm)', '10'], ['Height (cm)', '10'], ['Weight (kg)', '3']]) {
      await user.type(screen.getByLabelText(`${label} (package 2)`), v)
    }
    expect(totals).toHaveTextContent('Packages: 2 · Actual weight: 7 kg · Chargeable weight: 7 kg')

    await user.click(screen.getByRole('button', { name: 'Remove package 1' }))
    expect(screen.getAllByRole('group')).toHaveLength(1)
    expect(totals).toHaveTextContent('Packages: 1 · Actual weight: 3 kg')
    expect(screen.getByRole('button', { name: 'Remove package 1' })).toBeDisabled()
  })
})
