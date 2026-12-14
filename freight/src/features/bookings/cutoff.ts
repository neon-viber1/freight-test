import type { BookingRecord } from '../../domain'
import type { FieldError } from '../../domain'

export const CUTOFF_MS = 4 * 60 * 60 * 1000
export const MIN_CANCEL_REASON_LENGTH = 5

export const REASON_CANCELLED = 'Booking is cancelled and can no longer be changed.'
export const REASON_CUTOFF = 'Changes are closed within 4 hours of the pickup window start.'
export const REASON_CANCEL_TOO_SHORT = 'Cancellation reason must be at least 5 characters.'
export const reasonNotBooked = (status: string) => `Shipment is no longer Booked (status: ${status}).`

export interface BookingActionState {
  canEdit: boolean
  canCancel: boolean
  /** Why the actions are disabled; null when they are enabled. */
  reason: string | null
}

/**
 * Edit and cancel are allowed only while the booking is not cancelled, the shipment is still booked and
 * the pickup window starts strictly more than 4 hours after `now` (exactly 4 hours is closed).
 */
export function getBookingActionState(
  booking: Pick<BookingRecord, 'status' | 'pickupWindow'>,
  shipment: { status: string },
  now: Date,
): BookingActionState {
  const closed = (reason: string): BookingActionState => ({ canEdit: false, canCancel: false, reason })
  if (booking.status === 'Cancelled') return closed(REASON_CANCELLED)
  if (shipment.status !== 'booked') return closed(reasonNotBooked(shipment.status))
  const start = Date.parse(booking.pickupWindow.start)
  if (Number.isNaN(start) || start - now.getTime() <= CUTOFF_MS) return closed(REASON_CUTOFF)
  return { canEdit: true, canCancel: true, reason: null }
}

/** Trims the reason; fewer than 5 characters is a field error. */
export function validateCancelReason(reason: string | null | undefined): { valid: boolean; errors: FieldError[]; reason: string } {
  const trimmed = typeof reason === 'string' ? reason.trim() : ''
  if (trimmed.length < MIN_CANCEL_REASON_LENGTH) {
    return { valid: false, errors: [{ field: 'reason', message: REASON_CANCEL_TOO_SHORT }], reason: trimmed }
  }
  return { valid: true, errors: [], reason: trimmed }
}
