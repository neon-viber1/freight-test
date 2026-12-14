import { useState, type FormEvent } from 'react'
import type { ShipmentRepository, TrackingService } from '../../adapters'
import { mockShipmentRepository } from '../../mock'
import { demoTracking } from '../../tracking'
import { lookupTracking, statusLabel, type TrackingLookupResult } from './publicTracking'

export const MALFORMED_MESSAGE = 'Enter a valid tracking number, for example REF-001.'
export const NOT_FOUND_MESSAGE = 'No shipment found for this tracking number.'

interface Props {
  repository?: ShipmentRepository
  tracking?: TrackingService
}

/** Public tracking lookup. Shows status, last location and timeline only, never party or address data. */
export function TrackPage({ repository = mockShipmentRepository, tracking = demoTracking }: Props) {
  const [value, setValue] = useState('')
  const [result, setResult] = useState<TrackingLookupResult | undefined>()

  const invalid = result?.kind === 'malformed' || result?.kind === 'not-found'

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setResult(await lookupTracking(value, repository, tracking))
  }

  return (
    <>
      <h1>Track a shipment</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="tracking-number">Tracking number</label>{' '}
        <input
          id="tracking-number"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'tracking-number-error' : undefined}
        />{' '}
        <button type="submit">Track</button>
      </form>
      {result?.kind === 'malformed' && <p id="tracking-number-error" role="alert">{MALFORMED_MESSAGE}</p>}
      {result?.kind === 'not-found' && <p id="tracking-number-error" role="alert">{NOT_FOUND_MESSAGE}</p>}
      {result?.kind === 'found' && (
        <section aria-label="Tracking result">
          <h2>{result.data.trackingNumber}</h2>
          <p>
            Status: <strong data-testid="track-status">{statusLabel(result.data.status)}</strong>
          </p>
          <p>
            Last location: <strong data-testid="track-location">{result.data.lastLocation}</strong>
          </p>
          <h3>Timeline</h3>
          {result.data.events.length === 0 ? (
            <p>No events yet.</p>
          ) : (
            <ol aria-label="Timeline">
              {result.data.events.map((ev, i) => (
                <li key={i}>
                  {statusLabel(ev.status)} — {ev.location} — {ev.occurredAt}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </>
  )
}
