import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Clock } from '../../adapters'
import type { BookingRecord } from '../../domain'
import type { MockShipment } from '../../mock'
import { editBooking, cancelBooking } from './bookingMutations'
import type { BookingActionDeps } from './bookingMutations'
import { getBookingActionState } from './cutoff'

const pad = (n: number) => String(n).padStart(2, '0')
/** ISO timestamp to a datetime-local value in local time. */
function toLocalInput(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

interface Props {
  booking: BookingRecord
  shipment: MockShipment
  deps: BookingActionDeps
  clock: Clock
  onChanged: (booking: BookingRecord, shipment: MockShipment) => void
}

/** Booking summary with Edit and Cancel actions gated by the cutoff rule. */
export function BookingActions({ booking, shipment, deps, clock, onChanged }: Props) {
  const [mode, setMode] = useState<'none' | 'edit' | 'cancel'>('none')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [contactName, setContactName] = useState(booking.pickupContact.name)
  const [contactPhoneOrEmail, setContactPhoneOrEmail] = useState(booking.pickupContact.phoneOrEmail)
  const [start, setStart] = useState(toLocalInput(booking.pickupWindow.start))
  const [end, setEnd] = useState(toLocalInput(booking.pickupWindow.end))
  const [reason, setReason] = useState('')

  const state = getBookingActionState(booking, shipment, clock.now())
  const cancelled = booking.status === 'Cancelled'

  const apply = (result: Awaited<ReturnType<typeof editBooking>>) => {
    if (!result.ok) {
      setErrors(Object.fromEntries(result.errors.map((e) => [e.field, e.message])))
      return
    }
    setErrors({})
    setMode('none')
    onChanged(result.booking, result.shipment)
  }

  const submitEdit = async (e: FormEvent) => {
    e.preventDefault()
    apply(
      await editBooking(deps, booking.id, {
        pickupWindow: { start, end },
        pickupContact: { name: contactName, phoneOrEmail: contactPhoneOrEmail },
      }),
    )
  }
  const submitCancel = async (e: FormEvent) => {
    e.preventDefault()
    apply(await cancelBooking(deps, booking.id, reason))
  }
  const open = (m: 'edit' | 'cancel') => {
    setErrors({})
    setMode(m)
  }

  const err = (field: string) =>
    errors[field] ? <p role="alert" className="field-error" id={`ba-err-${field}`}>{errors[field]}</p> : null

  return (
    <section aria-labelledby="sd-booking" className="booking-actions">
      <h2 id="sd-booking">Booking</h2>
      <dl>
        <dt>Booking reference</dt><dd>{booking.reference}</dd>
        <dt>Booking status</dt><dd><span className="badge">{booking.status}</span></dd>
        <dt>Pickup contact</dt><dd>{booking.pickupContact.name} ({booking.pickupContact.phoneOrEmail})</dd>
        <dt>Pickup window</dt><dd>{new Date(booking.pickupWindow.start).toLocaleString()} – {new Date(booking.pickupWindow.end).toLocaleString()}</dd>
        {cancelled && (<><dt>Cancellation reason</dt><dd>Reason: {booking.cancellationReason}</dd></>)}
      </dl>

      <div className="actions">
        <button type="button" disabled={!state.canEdit} aria-describedby={state.reason ? 'ba-reason' : undefined} onClick={() => open('edit')}>
          Edit booking
        </button>{' '}
        <button type="button" disabled={!state.canCancel} aria-describedby={state.reason ? 'ba-reason' : undefined} onClick={() => open('cancel')}>
          Cancel booking
        </button>
        {state.reason && <p id="ba-reason" className="action-reason">{state.reason}</p>}
      </div>
      {errors.booking && <p role="alert" className="field-error">{errors.booking}</p>}

      {mode === 'edit' && state.canEdit && (
        <form onSubmit={submitEdit} noValidate aria-label="Edit booking">
          <div>
            <label htmlFor="ba-name">Pickup contact name</label>{' '}
            <input id="ba-name" value={contactName} onChange={(e) => setContactName(e.target.value)} aria-invalid={!!errors.contactName} />
            {err('contactName')}
          </div>
          <div>
            <label htmlFor="ba-contact">Pickup contact phone or email</label>{' '}
            <input id="ba-contact" value={contactPhoneOrEmail} onChange={(e) => setContactPhoneOrEmail(e.target.value)} aria-invalid={!!errors.contactPhoneOrEmail} />
            {err('contactPhoneOrEmail')}
          </div>
          <div>
            <label htmlFor="ba-start">Pickup window start</label>{' '}
            <input id="ba-start" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} aria-invalid={!!errors.pickupWindow} />
          </div>
          <div>
            <label htmlFor="ba-end">Pickup window end</label>{' '}
            <input id="ba-end" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} aria-invalid={!!errors.pickupWindow} />
            {err('pickupWindow')}
          </div>
          <button type="submit">Save changes</button>{' '}
          <button type="button" onClick={() => setMode('none')}>Discard</button>
        </form>
      )}

      {mode === 'cancel' && state.canCancel && (
        <form onSubmit={submitCancel} noValidate aria-label="Cancel booking">
          <label htmlFor="ba-reason-input">Cancellation reason</label>
          <div>
            <textarea id="ba-reason-input" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={!!errors.reason} aria-describedby={errors.reason ? 'ba-err-reason' : undefined} />
            {err('reason')}
          </div>
          <button type="submit">Confirm cancellation</button>{' '}
          <button type="button" onClick={() => setMode('none')}>Keep booking</button>
        </form>
      )}
    </section>
  )
}
