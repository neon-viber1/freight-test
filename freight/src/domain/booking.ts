import type { Money } from '../adapters/types'
import type { GoodsDeclaration } from './goods'
import type { QuoteLine } from './quote'
import type { FieldError, ValidationResult } from './types'

export const BOOKING_REFERENCE_PREFIX = 'FRT-'

/** Formats a 1-based sequence number as a booking reference, e.g. 1 -> "FRT-000001". */
export function formatBookingReference(sequence: number): string {
  return `${BOOKING_REFERENCE_PREFIX}${String(sequence).padStart(6, '0')}`
}

/** Price copied from the selected quote at booking time. Later quote or rate card changes do not affect it. */
export interface FrozenPrice {
  lines: QuoteLine[]
  total: Money
}

export interface PickupContact {
  name: string
  /** Phone number or email address. */
  phoneOrEmail: string
}

export interface PickupWindow {
  start: string // ISO timestamp
  end: string // ISO timestamp
}

export interface BookingRecord {
  id: string
  /** Sequential per demo session, e.g. FRT-000001. */
  reference: string
  status: 'Confirmed' | 'Cancelled'
  shipmentId: string
  shipperReference: string
  pickupContact: PickupContact
  pickupWindow: PickupWindow
  frozenPrice: FrozenPrice
  /** Validated declared contents. */
  goodsDeclaration: GoodsDeclaration
  origin: string
  destination: string
  serviceLevel: string
  /** Username of the signed-in user who booked. Shippers only see their own bookings; Dispatchers see all. */
  ownerUsername?: string
  createdAt: string // ISO timestamp
  /** Set only when status is Cancelled. */
  cancellationReason?: string
  cancelledAt?: string // ISO timestamp
}

/** Raw review-step input. The pickup window values are ISO timestamps or datetime-local strings; blank means missing. */
export interface BookingInput {
  shipperReference: string
  contactName: string
  contactPhoneOrEmail: string
  pickupStart: string
  pickupEnd: string
}

export const PICKUP_WINDOW_REQUIRED = 'Pickup window is required'

const blank = (v: unknown): boolean => typeof v !== 'string' || v.trim() === ''

/**
 * Pure validation shared by the review form and the booking service.
 * Fields: shipperReference, contactName, contactPhoneOrEmail, pickupWindow.
 * `now` comes from the Clock adapter, never from Date.now().
 */
export function validateBookingInput(input: Partial<BookingInput> | null | undefined, now: Date): ValidationResult {
  const errors: FieldError[] = []
  if (blank(input?.shipperReference)) errors.push({ field: 'shipperReference', message: 'Shipper reference is required' })
  if (blank(input?.contactName)) errors.push({ field: 'contactName', message: 'Pickup contact name is required' })
  if (blank(input?.contactPhoneOrEmail)) {
    errors.push({ field: 'contactPhoneOrEmail', message: 'Pickup contact phone or email is required' })
  }

  if (blank(input?.pickupStart) || blank(input?.pickupEnd)) {
    errors.push({ field: 'pickupWindow', message: PICKUP_WINDOW_REQUIRED })
  } else {
    const start = Date.parse(input!.pickupStart!)
    const end = Date.parse(input!.pickupEnd!)
    if (Number.isNaN(start) || Number.isNaN(end)) {
      errors.push({ field: 'pickupWindow', message: 'Pickup window is invalid' })
    } else if (end <= start) {
      errors.push({ field: 'pickupWindow', message: 'Pickup window end must be after the start' })
    } else if (start < now.getTime()) {
      errors.push({ field: 'pickupWindow', message: 'Pickup window cannot start in the past' })
    }
  }
  return { valid: errors.length === 0, errors }
}
