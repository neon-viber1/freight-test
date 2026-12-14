import { createMockBookingRepository, createMockShipmentRepository, resetDemoData, mockBookingRepository } from '../../mock'
import type { BookingSubmission, SelectedQuote } from './createBookingFromQuote'
import { createBookingFromQuote } from './createBookingFromQuote'
import type { GoodsDeclarationInput } from '../../domain'

const clock = { now: () => new Date('2026-06-10T12:00:00.000Z') }
const goods: GoodsDeclarationInput = { category: 'Electronics', hsCode: '847130', declaredValue: 1000, currency: 'EUR' }
const input: BookingSubmission = {
  goods,
  shipperReference: 'PO-1',
  contactName: 'Ada',
  contactPhoneOrEmail: 'ada@example.test',
  pickupStart: '2026-06-15T09:00:00.000Z',
  pickupEnd: '2026-06-15T12:00:00.000Z',
}
const makeSelected = (serviceLevel = 'Standard'): SelectedQuote => ({
  origin: 'Rotterdam',
  destination: 'Hamburg',
  serviceLevel,
  quote: {
    lines: [
      { code: 'base', amount: { minor: 1200, currency: 'EUR' } },
      { code: 'fuel', amount: { minor: 144, currency: 'EUR' } },
      { code: 'remote_area', amount: { minor: 0, currency: 'EUR' } },
    ],
    total: { minor: 1344, currency: 'EUR' },
    chargeableWeightKg: 10,
    eta: { minDays: 2, maxDays: 4 },
  },
})
const setup = () => ({ shipments: createMockShipmentRepository(), bookings: createMockBookingRepository(), clock })

describe('createBookingFromQuote', () => {
  it('creates a Confirmed booking with the price frozen and a linked Booked shipment', async () => {
    const deps = setup()
    const selected = makeSelected()
    const r = await createBookingFromQuote(deps, selected, input, 'shipper@demo.test')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.booking.reference).toMatch(/^FRT-\d{6}$/)
    expect(r.booking.reference).toBe('FRT-000001')
    expect(r.booking.status).toBe('Confirmed')
    expect(r.shipment.status).toBe('booked')
    expect(r.booking.shipmentId).toBe(r.shipment.id)
    expect(await deps.shipments.getById(r.shipment.id)).toMatchObject({ ownerUsername: 'shipper@demo.test', origin: 'Rotterdam' })

    const stored = await deps.bookings.getByReference('FRT-000001')
    expect(stored).toEqual(r.booking)
    expect(await deps.bookings.list()).toHaveLength(1)
    expect(stored?.frozenPrice.total).toEqual({ minor: 1344, currency: 'EUR' })

    // Mutating the quote afterwards must not change the stored price.
    selected.quote.total.minor = 1
    selected.quote.lines[0].amount.minor = 1
    const again = await deps.bookings.getById(r.booking.id)
    expect(again?.frozenPrice.total.minor).toBe(1344)
    expect(again?.frozenPrice.lines[0].amount.minor).toBe(1200)
  })

  it.each([
    ['start missing', { pickupStart: '' }],
    ['end missing', { pickupEnd: '' }],
    ['both missing', { pickupStart: '', pickupEnd: '' }],
  ])('rejects a missing pickup window (%s) with no writes and no reference consumed', async (_n, patch) => {
    const deps = setup()
    const shipmentsBefore = (await deps.shipments.list()).length
    const r = await createBookingFromQuote(deps, makeSelected(), { ...input, ...patch })
    expect(r).toEqual({ ok: false, errors: [{ field: 'pickupWindow', message: 'Pickup window is required' }] })
    expect(await deps.bookings.list()).toHaveLength(0)
    expect(await deps.shipments.list()).toHaveLength(shipmentsBefore)

    const next = await createBookingFromQuote(deps, makeSelected(), input)
    expect(next.ok && next.booking.reference).toBe('FRT-000001')
  })

  it('rejects an end before the start', async () => {
    const deps = setup()
    const r = await createBookingFromQuote(deps, makeSelected(), { ...input, pickupEnd: '2026-06-15T08:00:00.000Z' })
    expect(r.ok).toBe(false)
    expect(await deps.bookings.list()).toHaveLength(0)
  })

  it('issues unique sequential references', async () => {
    const deps = setup()
    const refs: string[] = []
    for (let i = 0; i < 3; i++) {
      const r = await createBookingFromQuote(deps, makeSelected(), input)
      if (r.ok) refs.push(r.booking.reference)
    }
    expect(refs).toEqual(['FRT-000001', 'FRT-000002', 'FRT-000003'])
  })

  it('restarts the sequence at FRT-000001 after resetDemoData()', async () => {
    const deps = { ...setup(), bookings: mockBookingRepository }
    resetDemoData()
    await createBookingFromQuote(deps, makeSelected(), input)
    const second = await createBookingFromQuote(deps, makeSelected(), input)
    expect(second.ok && second.booking.reference).toBe('FRT-000002')
    resetDemoData()
    expect(await mockBookingRepository.list()).toHaveLength(0)
    const first = await createBookingFromQuote(deps, makeSelected(), input)
    expect(first.ok && first.booking.reference).toBe('FRT-000001')
    resetDemoData()
  })

  it('stores a valid goods declaration on the booking', async () => {
    const deps = setup()
    const r = await createBookingFromQuote(deps, makeSelected(), input)
    expect(r.ok && r.booking.goodsDeclaration).toEqual(goods)
    const stored = await deps.bookings.getByReference('FRT-000001')
    expect(stored?.goodsDeclaration).toEqual(goods)
  })

  it('stores the UN number for Dangerous goods on Standard service', async () => {
    const deps = setup()
    const dg = { ...goods, category: 'Dangerous goods', unNumber: 'UN1203' }
    const r = await createBookingFromQuote(deps, makeSelected(), { ...input, goods: dg })
    expect(r.ok && r.booking.goodsDeclaration).toEqual(dg)
  })

  it('does not store a UN number on a non-dangerous category', async () => {
    const deps = setup()
    const r = await createBookingFromQuote(deps, makeSelected(), { ...input, goods: { ...goods, unNumber: 'UN1203' } })
    expect(r.ok && r.booking.goodsDeclaration).toEqual(goods)
  })

  it.each([
    ['bad HS code', { ...goods, hsCode: '12345' }, 'Standard', 'HS code must be 6 to 10 digits.'],
    ['Dangerous goods without UN number', { ...goods, category: 'Dangerous goods' }, 'Standard', 'Dangerous goods require a UN number.'],
    ['Dangerous goods on Economy', { ...goods, category: 'Dangerous goods', unNumber: 'UN1203' }, 'Economy', 'Dangerous goods cannot be shipped with Economy service.'],
    ['Perishables on Standard', { ...goods, category: 'Perishables' }, 'Standard', 'Perishables require Express service.'],
  ])('rejects %s with no writes and no reference consumed', async (_n, bad, level, message) => {
    const deps = setup()
    const shipmentsBefore = (await deps.shipments.list()).length
    const r = await createBookingFromQuote(deps, makeSelected(level), { ...input, goods: bad })
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors.map((e) => e.message)).toEqual([message])
    expect(await deps.bookings.list()).toHaveLength(0)
    expect(await deps.shipments.list()).toHaveLength(shipmentsBefore)
    const next = await createBookingFromQuote(deps, makeSelected(), input)
    expect(next.ok && next.booking.reference).toBe('FRT-000001')
  })

  it('accepts Perishables on Express', async () => {
    const r = await createBookingFromQuote(setup(), makeSelected('Express'), { ...input, goods: { ...goods, category: 'Perishables' } })
    expect(r.ok).toBe(true)
  })

  it('reports contact and goods errors together', async () => {
    const r = await createBookingFromQuote(setup(), makeSelected(), { ...input, contactName: '', goods: { ...goods, hsCode: '' } })
    expect(!r.ok && r.errors.map((e) => e.field)).toEqual(['contactName', 'hsCode'])
  })
})
