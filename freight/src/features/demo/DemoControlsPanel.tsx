import { useState } from 'react'
import type { Clock } from '../../adapters'
import type { TrackingSimulator } from '../../tracking'

export interface DemoControlsPanelProps {
  tracking: TrackingSimulator
  clock: Clock
  onReset: () => void
}

export function DemoControlsPanel({ tracking, clock, onReset }: DemoControlsPanelProps) {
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
      <p>Simulated time: {now.toISOString()}</p>
      {total !== undefined && <p>Tracking events: {total}</p>}
      <p aria-live="polite">{message}</p>
    </section>
  )
}
