import type { ShipmentRepository, TrackingEvent, TrackingService } from '../../adapters'
import { EXCEPTION_LABELS, isExceptionStatus } from '../../tracking/exceptions'
import { TRACKING_LABELS, type TrackingStatus } from '../../tracking/sequence'

/** Tracking numbers are shipment references, e.g. REF-001. Matching ignores case. */
const TRACKING_NUMBER_PATTERN = /^REF-\d{3,}$/

export function normalizeTrackingNumber(input: string): string {
  return input.trim().toUpperCase()
}

export function isWellFormedTrackingNumber(input: string): boolean {
  return TRACKING_NUMBER_PATTERN.test(normalizeTrackingNumber(input))
}

export interface PublicTrackingEvent {
  status: string
  occurredAt: string
  location: string
}

/** The only data shown on the public page. Fields are listed explicitly so new Shipment fields stay private. */
export interface PublicTracking {
  trackingNumber: string
  status: string
  lastLocation: string
  events: PublicTrackingEvent[]
}

export const PUBLIC_TRACKING_KEYS = ['trackingNumber', 'status', 'lastLocation', 'events'] as const

export function statusLabel(status: string): string {
  if (isExceptionStatus(status)) return EXCEPTION_LABELS[status]
  return TRACKING_LABELS[status as TrackingStatus] ?? status
}

export function toPublicTracking(
  shipment: { reference: string; origin: string; status: string },
  events: readonly TrackingEvent[],
): PublicTracking {
  const ordered = [...events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
  const last = ordered[ordered.length - 1]
  return {
    trackingNumber: shipment.reference,
    status: shipment.status,
    lastLocation: last ? last.location : shipment.origin,
    events: ordered.map((e) => ({ status: e.status, occurredAt: e.occurredAt, location: e.location })),
  }
}

export type TrackingLookupResult =
  | { kind: 'malformed' }
  | { kind: 'not-found' }
  | { kind: 'found'; data: PublicTracking }

export async function lookupTracking(
  input: string,
  repository: ShipmentRepository,
  tracking: TrackingService,
): Promise<TrackingLookupResult> {
  if (!isWellFormedTrackingNumber(input)) return { kind: 'malformed' }
  const number = normalizeTrackingNumber(input)
  const shipment = (await repository.list()).find((s) => s.reference === number)
  if (!shipment) return { kind: 'not-found' }
  return { kind: 'found', data: toPublicTracking(shipment, await tracking.getTrackingEvents(number)) }
}
