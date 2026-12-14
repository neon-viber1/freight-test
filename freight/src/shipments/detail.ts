import type { TrackingEvent } from '../adapters'
import { totalChargeableWeightKg, type Package, type Party } from '../domain'
import { carriers, customers, locations, type MockShipment } from '../mock'
import { EXCEPTION_LABELS, TRACKING_LABELS, isExceptionStatus, type TrackingStatus } from '../tracking'

/** Newest first by occurredAt; ties keep the later-recorded event first. Does not mutate the input. */
export function sortEventsNewestFirst(events: readonly TrackingEvent[]): TrackingEvent[] {
  return events
    .map((e, i) => ({ e, i, t: Date.parse(e.occurredAt) }))
    .sort((a, b) => b.t - a.t || b.i - a.i)
    .map((x) => x.e)
}

/** Badge text for a status: the tracking label when known, otherwise a readable form of the raw value. */
export function statusLabel(status: string): string {
  if (isExceptionStatus(status)) return EXCEPTION_LABELS[status]
  if (status in TRACKING_LABELS) return TRACKING_LABELS[status as TrackingStatus]
  const text = status.replace(/_/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export interface ShipmentParties {
  shipper: Party
  consignee: Party
  origin: Party
  destination: Party
}

const partyFor = (name: string, city: string): Party => ({
  name,
  address: {
    street: '1 Example Quay',
    city,
    postalCode: '00000',
    country: locations.find((l) => l.name === city)?.country ?? '—',
  },
})

/** Seeded shipments carry no structured parties or packages, so these are derived deterministically (synthetic). */
export function deriveParties(s: MockShipment): ShipmentParties {
  const shipperName = customers.find((c) => c.id === s.customerId)?.name ?? '—'
  const consigneeName = s.consignee ?? '—'
  return {
    shipper: partyFor(shipperName, s.origin),
    consignee: partyFor(consigneeName, s.destination),
    origin: partyFor(shipperName, s.origin),
    destination: partyFor(consigneeName, s.destination),
  }
}

export function derivePackages(_s: MockShipment): Package[] {
  return [{ lengthCm: 40, widthCm: 30, heightCm: 20, weightKg: 12 }]
}

export const carrierName = (s: MockShipment): string => carriers.find((c) => c.id === s.carrierId)?.name ?? '—'

export const totalChargeableKg = (pkgs: readonly Package[]): number => totalChargeableWeightKg(pkgs)
