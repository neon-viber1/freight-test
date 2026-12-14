import type { TrackingEvent } from '../adapters'
import { derivePackages, deriveParties, sortEventsNewestFirst, statusLabel } from './detail'
import { shipments } from '../mock'

const ev = (id: string, occurredAt: string): TrackingEvent => ({ id, trackingNumber: 'R', status: 'booked', location: 'X', occurredAt })

describe('detail helpers', () => {
  it('sorts newest first without mutating, ties later-first', () => {
    const input = [ev('a', '2026-01-01T00:00:00Z'), ev('b', '2026-01-03T00:00:00Z'), ev('c', '2026-01-03T00:00:00Z')]
    expect(sortEventsNewestFirst(input).map((e) => e.id)).toEqual(['c', 'b', 'a'])
    expect(input.map((e) => e.id)).toEqual(['a', 'b', 'c'])
  })
  it('labels statuses', () => {
    expect(statusLabel('arrived_destination_hub')).toBe('Arrived destination hub')
    expect(statusLabel('at_customs')).toBe('At customs')
    expect(statusLabel('cancelled')).toBe('Cancelled')
  })
  it('derives deterministic parties and packages', () => {
    const p = deriveParties(shipments[0])
    expect(p.shipper.name).toBe('Example Imports Ltd')
    expect(p.origin.address.country).toBe('NL')
    expect(derivePackages(shipments[0])).toEqual(derivePackages(shipments[0]))
  })
})
