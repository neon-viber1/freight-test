import type { QuoteLineCode, RateQuote } from '../../domain'
import type { ServiceLevel } from '../../mock'
import { formatMoney } from './formatMoney'

const LINE_LABELS: Record<QuoteLineCode, string> = {
  base: 'Base',
  fuel: 'Fuel surcharge (12%)',
  remote_area: 'Remote-area surcharge',
}

export function QuoteCard({ serviceLevel, quote }: { serviceLevel: ServiceLevel; quote: RateQuote }) {
  const { minDays, maxDays } = quote.eta
  return (
    <li className="quote-card" aria-label={`${serviceLevel} quote`}>
      <h3>{serviceLevel}</h3>
      <dl>
        {quote.lines.map((line) => (
          <div key={line.code} className="quote-line">
            <dt>{LINE_LABELS[line.code]}</dt>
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
    </li>
  )
}
