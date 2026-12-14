import type { Clock } from '../../adapters'
import { validateBookingInput } from '../../domain'
import type { BookingRecord, FieldError, PickupContact, PickupWindow } from '../../domain'
import type { MockBookingRepository, MockShipment, MockShipmentRepository } from '../../mock'
import { getBookingActionState, validateCancelReason } from './cutoff'

export interface BookingActionDeps {
  shipments: MockShipmentRepository
  bookings: MockBookingRepository
  clock: Clock
}

export type BookingActionResult =
  | { ok: true; booking: BookingRecord; shipment: MockShipment }
  | { ok: false; errors: FieldError[] }

const fail = (field: string, message: string): BookingActionResult => ({ ok: false, errors: [{ field, message }] })

async function load(deps: BookingActionDeps, bookingId: string) {
  const booking = await deps.bookings.getById(bookingId)
  const shipment = booking && (await deps.shipments.getById(booking.shipmentId))
  return booking && shipment ? { booking, shipment } : undefined
}

/**
 * Changes only the pickup window and contact. The cutoff is re-checked with the injected clock at call time,
 * so a stale screen cannot edit past the cutoff.
 */
export async function editBooking(
  deps: BookingActionDeps,
  bookingId: string,
  input: { pickupWindow: PickupWindow; pickupContact: PickupContact },
): Promise<BookingActionResult> {
  const found = await load(deps, bookingId)
  if (!found) return fail('booking', 'Booking not found')
  const now = deps.clock.now()
  const state = getBookingActionState(found.booking, found.shipment, now)
  if (!state.canEdit) return fail('booking', state.reason!)

  const validation = validateBookingInput(
    {
      shipperReference: found.booking.shipperReference,
      contactName: input.pickupContact.name,
      contactPhoneOrEmail: input.pickupContact.phoneOrEmail,
      pickupStart: input.pickupWindow.start,
      pickupEnd: input.pickupWindow.end,
    },
    now,
  )
  if (!validation.valid) return { ok: false, errors: validation.errors }

  const booking = (await deps.bookings.update(bookingId, {
    pickupContact: { name: input.pickupContact.name.trim(), phoneOrEmail: input.pickupContact.phoneOrEmail.trim() },
    pickupWindow: {
      start: new Date(input.pickupWindow.start).toISOString(),
      end: new Date(input.pickupWindow.end).toISOString(),
    },
  }))!
  return { ok: true, booking, shipment: found.shipment }
}

/** Cancels the booking and its shipment. Requires a trimmed reason of at least 5 characters. */
export async function cancelBooking(deps: BookingActionDeps, bookingId: string, reason: string): Promise<BookingActionResult> {
  const found = await load(deps, bookingId)
  if (!found) return fail('booking', 'Booking not found')
  const now = deps.clock.now()
  const state = getBookingActionState(found.booking, found.shipment, now)
  if (!state.canCancel) return fail('booking', state.reason!)

  const check = validateCancelReason(reason)
  if (!check.valid) return { ok: false, errors: check.errors }

  const booking = (await deps.bookings.update(bookingId, {
    status: 'Cancelled',
    cancellationReason: check.reason,
    cancelledAt: now.toISOString(),
  }))!
  const shipment = (await deps.shipments.update(found.shipment.id, { status: 'cancelled' }))!
  return { ok: true, booking, shipment }
}
