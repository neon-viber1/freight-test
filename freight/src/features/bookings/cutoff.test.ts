import { getBookingActionState, validateCancelReason, CUTOFF_MS, REASON_CANCELLED, REASON_CUTOFF, reasonNotBooked } from './cutoff'

const P = Date.parse('2026-03-10T12:00:00.000Z')
const booking = (status: 'Confirmed' | 'Cancelled' = 'Confirmed') => ({
  status,
  pickupWindow: { start: new Date(P).toISOString(), end: new Date(P + 3600000).toISOString() },
})
const at = (ms: number) => new Date(P - ms)

describe('getBookingActionState', () => {
  it('is enabled 1 ms before the 4 hour cutoff', () => {
    expect(getBookingActionState(booking(), { status: 'booked' }, at(CUTOFF_MS + 1))).toEqual({ canEdit: true, canCancel: true, reason: null })
  })
  it('is disabled at exactly 4 hours', () => {
    expect(getBookingActionState(booking(), { status: 'booked' }, at(CUTOFF_MS))).toEqual({ canEdit: false, canCancel: false, reason: REASON_CUTOFF })
  })
  it('is disabled 1 ms after the cutoff', () => {
    expect(getBookingActionState(booking(), { status: 'booked' }, at(CUTOFF_MS - 1)).canEdit).toBe(false)
  })
  it('is disabled after the pickup window starts', () => {
    expect(getBookingActionState(booking(), { status: 'booked' }, at(-1))).toMatchObject({ canCancel: false, reason: REASON_CUTOFF })
  })
  it('is disabled when the shipment is no longer booked, even far ahead of pickup', () => {
    expect(getBookingActionState(booking(), { status: 'in_transit' }, at(30 * CUTOFF_MS))).toEqual({
      canEdit: false, canCancel: false, reason: reasonNotBooked('in_transit'),
    })
  })
  it('is disabled for a cancelled booking and reports that first', () => {
    expect(getBookingActionState(booking('Cancelled'), { status: 'cancelled' }, at(30 * CUTOFF_MS)).reason).toBe(REASON_CANCELLED)
  })
})

describe('validateCancelReason', () => {
  it.each(['', '    ', 'abcd', '  abcd  '])('rejects %j', (r) => {
    const res = validateCancelReason(r)
    expect(res.valid).toBe(false)
    expect(res.errors).toEqual([{ field: 'reason', message: 'Cancellation reason must be at least 5 characters.' }])
  })
  it('accepts 5 characters and trims', () => {
    expect(validateCancelReason('abcde')).toMatchObject({ valid: true, reason: 'abcde' })
    expect(validateCancelReason('  abcde ')).toMatchObject({ valid: true, reason: 'abcde' })
  })
  it('rejects non-string input', () => {
    expect(validateCancelReason(undefined).valid).toBe(false)
  })
})
