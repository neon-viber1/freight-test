import { createMockBookingRepository, createMockShipmentRepository } from '../../mock'
import { cancelBooking, editBooking } from './bookingMutations'
import { CUTOFF_MS, REASON_CANCELLED, REASON_CUTOFF } from './cutoff'

const P = Date.parse('2026-03-10T12:00:00.000Z')
let nowMs = P - CUTOFF_MS - 60_000
const clock = { now: () => new Date(nowMs) }

async function setup() {
  nowMs = P - CUTOFF_MS - 60_000
  const shipments = createMockShipmentRepository({ clock })
  const bookings = createMockBookingRepository({ clock })
  const shipment = await shipments.create({ reference: 'PO-1', origin: 'Rotterdam', destination: 'Hamburg', status: 'booked' })
  const booking = await bookings.create({
    shipmentId: shipment.id, shipperReference: 'PO-1',
    pickupContact: { name: 'Ada', phoneOrEmail: 'ada@example.test' },
    pickupWindow: { start: new Date(P).toISOString(), end: new Date(P + 3_600_000).toISOString() },
    frozenPrice: { lines: [], total: { minor: 1344, currency: 'EUR' } },
    origin: 'Rotterdam', destination: 'Hamburg', serviceLevel: 'Standard',
    goodsDeclaration: { category: 'Electronics', hsCode: '847130', declaredValue: 1000, currency: 'EUR' },
  })
  return { deps: { shipments, bookings, clock }, booking, shipment }
}
const newWindow = { start: new Date(P + 86_400_000).toISOString(), end: new Date(P + 86_400_000 + 3_600_000).toISOString() }
const newContact = { name: 'Bob', phoneOrEmail: 'bob@example.test' }

describe('editBooking', () => {
  it('updates only pickup window and contact', async () => {
    const { deps, booking } = await setup()
    const res = await editBooking(deps, booking.id, { pickupWindow: newWindow, pickupContact: newContact })
    expect(res.ok).toBe(true)
    const stored = (await deps.bookings.getById(booking.id))!
    expect(stored).toEqual({ ...booking, pickupWindow: newWindow, pickupContact: newContact })
  })
  it('rejects at exactly 4 hours and leaves the booking unchanged', async () => {
    const { deps, booking } = await setup()
    nowMs = P - CUTOFF_MS
    const res = await editBooking(deps, booking.id, { pickupWindow: newWindow, pickupContact: newContact })
    expect(res).toEqual({ ok: false, errors: [{ field: 'booking', message: REASON_CUTOFF }] })
    expect(await deps.bookings.getById(booking.id)).toEqual(booking)
  })
  it('rejects when the clock crosses the cutoff after the screen rendered (stale UI)', async () => {
    const { deps, booking } = await setup()
    nowMs += 120_000
    expect((await editBooking(deps, booking.id, { pickupWindow: newWindow, pickupContact: newContact })).ok).toBe(false)
  })
  it('reports a missing pickup window and blank contact as field errors', async () => {
    const { deps, booking } = await setup()
    const res = await editBooking(deps, booking.id, { pickupWindow: { start: '', end: '' }, pickupContact: { name: ' ', phoneOrEmail: '' } })
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.errors.map((e) => e.field).sort()).toEqual(['contactName', 'contactPhoneOrEmail', 'pickupWindow'])
    expect(await deps.bookings.getById(booking.id)).toEqual(booking)
  })
  it('rejects a cancelled booking', async () => {
    const { deps, booking } = await setup()
    await cancelBooking(deps, booking.id, 'Customer request')
    const res = await editBooking(deps, booking.id, { pickupWindow: newWindow, pickupContact: newContact })
    expect(res).toEqual({ ok: false, errors: [{ field: 'booking', message: REASON_CANCELLED }] })
  })
  it('rejects when the shipment has left booked status', async () => {
    const { deps, booking, shipment } = await setup()
    await deps.shipments.update(shipment.id, { status: 'in_transit' })
    expect((await editBooking(deps, booking.id, { pickupWindow: newWindow, pickupContact: newContact })).ok).toBe(false)
  })
})

describe('cancelBooking', () => {
  it('cancels the booking and shipment with a trimmed reason and clock timestamp', async () => {
    const { deps, booking, shipment } = await setup()
    const res = await cancelBooking(deps, booking.id, '  Customer request  ')
    expect(res.ok).toBe(true)
    expect(await deps.bookings.getById(booking.id)).toMatchObject({
      status: 'Cancelled', cancellationReason: 'Customer request', cancelledAt: new Date(nowMs).toISOString(), reference: booking.reference,
    })
    expect((await deps.shipments.getById(shipment.id))!.status).toBe('cancelled')
  })
  it('rejects a 4 character reason and changes nothing', async () => {
    const { deps, booking, shipment } = await setup()
    const res = await cancelBooking(deps, booking.id, 'abcd')
    expect(res).toEqual({ ok: false, errors: [{ field: 'reason', message: 'Cancellation reason must be at least 5 characters.' }] })
    expect(await deps.bookings.getById(booking.id)).toEqual(booking)
    expect((await deps.shipments.getById(shipment.id))!.status).toBe('booked')
  })
  it('rejects at exactly 4 hours', async () => {
    const { deps, booking } = await setup()
    nowMs = P - CUTOFF_MS
    expect((await cancelBooking(deps, booking.id, 'Customer request')).ok).toBe(false)
  })
  it('cannot cancel twice', async () => {
    const { deps, booking } = await setup()
    await cancelBooking(deps, booking.id, 'Customer request')
    expect(await cancelBooking(deps, booking.id, 'Another reason')).toEqual({ ok: false, errors: [{ field: 'booking', message: REASON_CANCELLED }] })
  })
  it('reports an unknown booking', async () => {
    const { deps } = await setup()
    expect((await cancelBooking(deps, 'nope', 'Customer request')).ok).toBe(false)
  })
})
