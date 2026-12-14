import { useState } from 'react'
import type { Clock } from '../../adapters'
import { quote } from '../../domain'
import { locations, rateCard, serviceLevels } from '../../mock'
import { QuoteForm } from './QuoteForm'
import { QuoteResults } from './QuoteResults'
import type { LevelQuote } from './QuoteResults'
import { fieldId, firstErrorKey, initialFormState, validateForm } from './quoteFormModel'
import type { FormErrors, QuoteFormState } from './quoteFormModel'
import './quotes.css'

const systemClock: Clock = { now: () => new Date() }
const locationNames = locations.map((l) => l.name)

export function QuotesPage({ clock = systemClock }: { clock?: Clock }) {
  const [form, setForm] = useState<QuoteFormState>(initialFormState)
  const [errors, setErrors] = useState<FormErrors>({})
  const [results, setResults] = useState<LevelQuote[] | null>(null)
  const [laneError, setLaneError] = useState<string | null>(null)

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
    setResults(levelQuotes)
  }

  return (
    <div className="quotes-page">
      <h1>Quotes</h1>
      <div className="quotes-layout">
        <QuoteForm form={form} errors={errors} locations={locationNames} onChange={setForm} onSubmit={submit} />
        <QuoteResults results={results} laneError={laneError} />
      </div>
    </div>
  )
}
