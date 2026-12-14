import { useState } from 'react'
import type { Clock } from '../../adapters'
import { FUEL_SURCHARGE_RATE_PERCENT, quote } from '../../domain'
import { locations, rateCardStore, serviceLevels } from '../../mock'
import { QuoteForm } from './QuoteForm'
import { QuoteResults } from './QuoteResults'
import type { LevelQuote } from './QuoteResults'
import { fieldId, firstErrorKey, initialFormState, validateForm } from './quoteFormModel'
import type { FormErrors, QuoteFormState } from './quoteFormModel'
import type { SelectedQuote } from '../bookings/createBookingFromQuote'
import './quotes.css'

const systemClock: Clock = { now: () => new Date() }
const locationNames = locations.map((l) => l.name)

export function QuotesPage({ clock = systemClock, onBook }: { clock?: Clock; onBook?: (selected: SelectedQuote) => void }) {
  const [form, setForm] = useState<QuoteFormState>(initialFormState)
  const [errors, setErrors] = useState<FormErrors>({})
  const [results, setResults] = useState<LevelQuote[] | null>(null)
  const [fuelPercent, setFuelPercent] = useState(FUEL_SURCHARGE_RATE_PERCENT)
  const [laneError, setLaneError] = useState<string | null>(null)
  // Lane of the quotes currently shown, so a booking records what was priced rather than what is typed now.
  const [quotedLane, setQuotedLane] = useState({ origin: '', destination: '' })

  const submit = () => {
    setResults(null)
    setLaneError(null)
    const parsed = validateForm(form, clock.now())
    setErrors(parsed.errors)
    const first = firstErrorKey(parsed.errors, form.packages.length)
    if (first) {
      document.getElementById(fieldId(first))?.focus()
      return
    }

    const rateCard = rateCardStore.get()
    const levelQuotes: LevelQuote[] = []
    for (const serviceLevel of serviceLevels) {
      const r = quote({ origin: form.origin, destination: form.destination, packages: parsed.packages, serviceLevel }, rateCard)
      if (!r.ok) {
        if (r.error.code === 'UNSUPPORTED_LANE') {
          setLaneError(`No rates are available for ${form.origin} to ${form.destination}.`)
        } else {
          setErrors({ destination: r.error.message })
        }
        return
      }
      levelQuotes.push({ serviceLevel, quote: r.quote })
    }
    setFuelPercent(rateCard.fuelSurchargePercent ?? FUEL_SURCHARGE_RATE_PERCENT)
    setQuotedLane({ origin: form.origin, destination: form.destination })
    setResults(levelQuotes)
  }

  return (
    <div className="quotes-page">
      <h1>Quotes</h1>
      <div className="quotes-layout">
        <QuoteForm form={form} errors={errors} locations={locationNames} onChange={setForm} onSubmit={submit} />
        <QuoteResults
          results={results}
          fuelPercent={fuelPercent}
          laneError={laneError}
          onBook={onBook && ((r) => onBook({ ...quotedLane, serviceLevel: r.serviceLevel, quote: r.quote }))}
        />
      </div>
    </div>
  )
}
