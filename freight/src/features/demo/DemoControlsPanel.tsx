import { useEffect, useState } from 'react'
import type { Clock, Shipment, ShipmentRepository } from '../../adapters'
import { mockShipmentRepository } from '../../mock'
import { EXCEPTION_LABELS, EXCEPTION_TYPES, type ExceptionType, type TrackingSimulator } from '../../tracking'

export interface DemoControlsPanelProps {
  tracking: TrackingSimulator
  clock: Clock
  onReset: () => void
  /** Source of the shipments offered for raising exceptions. Defaults to the shared demo repository. */
  repository?: ShipmentRepository
}

export function DemoControlsPanel({ tracking, clock, onReset, repository = mockShipmentRepository }: DemoControlsPanelProps) {
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [shipmentId, setShipmentId] = useState('')
  const [exceptionType, setExceptionType] = useState<ExceptionType>('delay')
  useEffect(() => {
    let live = true
    repository.list().then((list) => {
      if (!live) return
      setShipments(list)
      setShipmentId((cur) => cur || list[0]?.id || '')
    })
    return () => {
      live = false
    }
  }, [repository])

  const [hours, setHours] = useState('24')
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(() => clock.now())
  const [total, setTotal] = useState<number | undefined>(undefined)

  const value = hours.trim() === '' ? NaN : Number(hours)
  const invalid = !Number.isFinite(value) || value <= 0

  const refresh = async () => {
    setNow(clock.now())
    setTotal((await tracking.getAllEvents()).length)
  }

  const advance = async () => {
    if (invalid) return
    const added = await tracking.advanceTime(value)
    setMessage(added === 0 ? 'No change' : `${added} tracking event${added === 1 ? '' : 's'} added`)
    await refresh()
  }

  const raise = async () => {
    const shipment = shipments.find((s) => s.id === shipmentId)
    const event = shipment && (await tracking.raiseException(shipment.id, exceptionType))
    setMessage(event ? `${EXCEPTION_LABELS[exceptionType]} raised on ${shipment.reference}` : 'Exception not raised: shipment is delivered, cancelled or unknown')
    await refresh()
  }

  const reset = async () => {
    onReset()
    setMessage('Demo data reset')
    await refresh()
  }

  return (
    <section className="demo-controls" aria-labelledby="demo-controls-title">
      <h2 id="demo-controls-title">Demo controls</h2>
      <label>
        Hours to advance
        <input type="number" min="0" step="any" value={hours} onChange={(e) => setHours(e.target.value)} aria-invalid={invalid} aria-describedby={invalid ? 'hours-error' : undefined} />
      </label>
      {invalid && (
        <p id="hours-error" role="alert">
          Enter a number of hours greater than 0.
        </p>
      )}
      <button type="button" onClick={advance} disabled={invalid}>
        Advance time
      </button>
      <button type="button" onClick={reset}>
        Reset data
      </button>
      <div className="raise-exception">
        <label>
          Shipment
          <select value={shipmentId} onChange={(e) => setShipmentId(e.target.value)}>
            {shipments.map((s) => (
              <option key={s.id} value={s.id}>{s.reference}</option>
            ))}
          </select>
        </label>
        <label>
          Exception type
          <select value={exceptionType} onChange={(e) => setExceptionType(e.target.value as ExceptionType)}>
            {EXCEPTION_TYPES.map((t) => (
              <option key={t} value={t}>{EXCEPTION_LABELS[t]}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={raise} disabled={!shipmentId}>Raise exception</button>
      </div>
      <p>Simulated time: {now.toISOString()}</p>
      {total !== undefined && <p>Tracking events: {total}</p>}
      <p aria-live="polite">{message}</p>
    </section>
  )
}
