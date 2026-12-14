import type { QuoteLineCode, RateQuote } from '../../domain'
import type { ServiceLevel } from '../../mock'
import { formatMoney } from './formatMoney'

const lineLabel = (code: QuoteLineCode, fuelPercent: number) =>
  code === 'base' ? 'Base' : code === 'fuel' ? `Fuel surcharge (${fuelPercent}%)` : 'Remote-area surcharge'

export function QuoteCard({ serviceLevel, quote, fuelPercent, onBook }: { serviceLevel: ServiceLevel; quote: RateQuote; fuelPercent: number; onBook?: () => void }) {
  const { minDays, maxDays } = quote.eta
  return (
    <li className="quote-card" aria-label={`${serviceLevel} quote`}>
      <h3>{serviceLevel}</h3>
      <dl>
        {quote.lines.map((line) => (
          <div key={line.code} className="quote-line">
            <dt>{lineLabel(line.code, fuelPercent)}</dt>
            <dd>{formatMoney(line.amount)}</dd>
          </div>
        ))}
        <div className="quote-line quote-total">
          <dt>Total</dt>
          <dd>{formatMoney(quote.total)}</dd>
        </div>
      </dl>
      <p className="quote-eta">
        ETA: {minDays}–{maxDays} business days
      </p>
      {onBook && (
        <button type="button" onClick={onBook} aria-label={`Book this quote (${serviceLevel})`}>
          Book this quote
        </button>
      )}
    </li>
  )
}
