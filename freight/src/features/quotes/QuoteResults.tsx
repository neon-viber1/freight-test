import type { RateQuote } from '../../domain'
import type { ServiceLevel } from '../../mock'
import { QuoteCard } from './QuoteCard'

export interface LevelQuote {
  serviceLevel: ServiceLevel
  quote: RateQuote
}

export function QuoteResults({ results, fuelPercent, laneError, onBook }: { results: LevelQuote[] | null; fuelPercent: number; laneError: string | null; onBook?: (r: LevelQuote) => void }) {
  return (
    <section className="quote-results" aria-labelledby="quote-results-heading">
      <h2 id="quote-results-heading">Results</h2>
      {laneError && (
        <p role="alert" className="form-error">
          {laneError}
        </p>
      )}
      {results && (
        <ul className="quote-list">
          {[...results]
            .sort((a, b) => a.quote.total.minor - b.quote.total.minor)
            .map((r) => (
              <QuoteCard key={r.serviceLevel} {...r} fuelPercent={fuelPercent} onBook={onBook && (() => onBook(r))} />
            ))}
        </ul>
      )}
      {!results && !laneError && <p>Enter shipment details to see quotes.</p>}
    </section>
  )
}
