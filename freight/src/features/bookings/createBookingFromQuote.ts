import type { Clock } from '../../adapters'
import { toGoodsDeclaration, validateBookingInput, validateGoodsDeclaration } from '../../domain'
import type { BookingInput, BookingRecord, FieldError, GoodsDeclarationInput, RateQuote } from '../../domain'
import type { MockBookingRepository, MockShipment, MockShipmentRepository } from '../../mock'

/** The quote a user picked, with the lane and service level it was priced for. */
export interface SelectedQuote {
  origin: string
  destination: string
  serviceLevel: string
  quote: RateQuote
}

export interface BookingDeps {
  shipments: MockShipmentRepository
  bookings: MockBookingRepository
  clock: Clock
}

/** Review-step input plus the declared contents. */
export interface BookingSubmission extends BookingInput {
  goods: GoodsDeclarationInput
}

export type CreateBookingResult =
  | { ok: true; booking: BookingRecord; shipment: MockShipment }
  | { ok: false; errors: FieldError[] }

/** Validates the booking details and the goods declaration first; a rejected request writes nothing and does not consume a booking reference. */
export async function createBookingFromQuote(
  deps: BookingDeps,
  selected: SelectedQuote,
  input: BookingSubmission,
  ownerUsername?: string,
): Promise<CreateBookingResult> {
  const validation = validateBookingInput(input, deps.clock.now())
  const goods = validateGoodsDeclaration(input.goods, selected.serviceLevel)
  const errors = [...validation.errors, ...goods.errors]
  if (errors.length > 0) return { ok: false, errors }

  const shipment = await deps.shipments.create({
    reference: input.shipperReference.trim(),
    origin: selected.origin,
    destination: selected.destination,
    status: 'booked',
    serviceLevel: selected.serviceLevel as MockShipment['serviceLevel'],
    ownerUsername,
  })
  const booking = await deps.bookings.create({
    shipmentId: shipment.id,
    shipperReference: input.shipperReference.trim(),
    pickupContact: { name: input.contactName.trim(), phoneOrEmail: input.contactPhoneOrEmail.trim() },
    pickupWindow: {
      start: new Date(input.pickupStart).toISOString(),
      end: new Date(input.pickupEnd).toISOString(),
    },
    goodsDeclaration: toGoodsDeclaration(input.goods),
    frozenPrice: { lines: selected.quote.lines, total: selected.quote.total },
    origin: selected.origin,
    destination: selected.destination,
    serviceLevel: selected.serviceLevel,
    ownerUsername,
  })
  return { ok: true, booking, shipment }
}
