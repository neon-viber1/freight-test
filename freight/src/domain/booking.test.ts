import { formatBookingReference, validateBookingInput } from './booking'
import type { BookingInput } from './booking'

const now = new Date('2026-06-10T12:00:00.000Z')
const valid: BookingInput = {
  shipperReference: 'PO-1',
  contactName: 'Ada',
  contactPhoneOrEmail: 'ada@example.test',
  pickupStart: '2026-06-15T09:00:00.000Z',
  pickupEnd: '2026-06-15T12:00:00.000Z',
}
const errorsOf = (patch: Partial<BookingInput>) => validateBookingInput({ ...valid, ...patch }, now).errors

describe('formatBookingReference', () => {
  it('zero-pads to six digits', () => {
    expect(formatBookingReference(1)).toBe('FRT-000001')
    expect(formatBookingReference(42)).toBe('FRT-000042')
    expect(formatBookingReference(1234567)).toBe('FRT-1234567')
  })
})

describe('validateBookingInput', () => {
  it('accepts valid input', () => {
    expect(validateBookingInput(valid, now)).toEqual({ valid: true, errors: [] })
  })

  it.each([
    ['start missing', { pickupStart: '' }],
    ['end missing', { pickupEnd: '' }],
    ['both missing', { pickupStart: '', pickupEnd: '' }],
    ['whitespace only', { pickupStart: ' ', pickupEnd: ' ' }],
  ])('rejects a missing pickup window (%s)', (_n, patch) => {
    expect(errorsOf(patch)).toEqual([{ field: 'pickupWindow', message: 'Pickup window is required' }])
  })

  it('rejects an end that is not after the start, and an unparseable window', () => {
    expect(errorsOf({ pickupEnd: valid.pickupStart })[0].field).toBe('pickupWindow')
    expect(errorsOf({ pickupEnd: '2026-06-15T08:00:00.000Z' })[0].message).toMatch(/after the start/)
    expect(errorsOf({ pickupStart: 'nope' })[0].message).toBe('Pickup window is invalid')
  })

  it('rejects a start before the clock time', () => {
    expect(errorsOf({ pickupStart: '2026-06-10T11:00:00.000Z', pickupEnd: '2026-06-10T11:30:00.000Z' })[0].message).toMatch(/past/)
  })

  it('rejects blank shipper reference and contact fields', () => {
    expect(errorsOf({ shipperReference: ' ', contactName: '', contactPhoneOrEmail: '' }).map((e) => e.field)).toEqual([
      'shipperReference', 'contactName', 'contactPhoneOrEmail',
    ])
  })
})
