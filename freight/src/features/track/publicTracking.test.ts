import { createMockShipmentRepository, customers, shipments } from '../../mock'
import { createSimulatedClock } from '../../tracking/clock'
import { createTrackingSimulator } from '../../tracking/trackingSimulator'
import { PUBLIC_TRACKING_KEYS, isWellFormedTrackingNumber, lookupTracking, toPublicTracking } from './publicTracking'

function setup() {
  const clock = createSimulatedClock()
  const repository = createMockShipmentRepository()
  const tracking = createTrackingSimulator({ clock, repository })
  return { clock, repository, tracking }
}

describe('isWellFormedTrackingNumber', () => {
  it('accepts seeded numbers, trimmed and in any case', () => {
    expect(isWellFormedTrackingNumber('REF-001')).toBe(true)
    expect(isWellFormedTrackingNumber('  ref-012 ')).toBe(true)
  })
  it.each(['', '   ', 'abc', 'REF-0011x', 'REF-001 REF-002', 'XYZ-001', 'REF-', 'REF-01'])('rejects %j', (v) => {
    expect(isWellFormedTrackingNumber(v)).toBe(false)
  })
})

describe('toPublicTracking', () => {
  it('returns exactly the allow-listed keys and no party data', async () => {
    const { repository, tracking } = setup()
    const s = shipments[6] // delivered, has customerId
    const result = toPublicTracking(s, await tracking.getTrackingEvents(s.reference))
    expect(Object.keys(result).sort()).toEqual([...PUBLIC_TRACKING_KEYS].sort())
    expect(Object.keys(result.events[0]).sort()).toEqual(['location', 'occurredAt', 'status'])
    const json = JSON.stringify(result)
    for (const c of customers) expect(json).not.toContain(c.name)
    expect(json).not.toContain(s.customerId!)
    void repository
  })
  it('falls back to the origin when there are no events', () => {
    expect(toPublicTracking({ reference: 'REF-001', origin: 'Rotterdam', status: 'created' }, []).lastLocation).toBe('Rotterdam')
  })
})

describe('lookupTracking', () => {
  it('returns malformed, not-found and found', async () => {
    const { repository, tracking } = setup()
    expect(await lookupTracking('abc', repository, tracking)).toEqual({ kind: 'malformed' })
    expect(await lookupTracking('REF-999', repository, tracking)).toEqual({ kind: 'not-found' })
    const found = await lookupTracking(' ref-007 ', repository, tracking)
    expect(found.kind).toBe('found')
    if (found.kind === 'found') {
      expect(found.data.trackingNumber).toBe('REF-007')
      expect(found.data.status).toBe('delivered')
      expect(found.data.events.at(-1)?.status).toBe('delivered')
    }
  })
})
