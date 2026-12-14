import type { TrackingEvent } from '../adapters'
import type { MockShipment } from '../mock'
import { isExceptionStatus, EXCEPTION_LABELS } from '../tracking/exceptions'

/** Display order of the status chart; zero-count statuses are kept. */
export const STATUS_ORDER = ['created', 'booked', 'in_transit', 'at_customs', 'delayed', 'delivered', 'cancelled'] as const

/** Statuses counted as "in transit" (the simulator treats delayed and at_customs as in flight). */
const IN_TRANSIT_STATUSES: readonly string[] = ['in_transit', 'at_customs', 'delayed']
const CLOSED_STATUSES: readonly string[] = ['delivered', 'cancelled']

export interface ExceptionRow {
  id: string
  reference: string
  type: string
  location: string
  occurredAt: string
}

export interface DashboardMetrics {
  inTransit: number
  /** Whole percent of delivered shipments that arrived by their ETA; null when none can be judged. */
  onTimePercent: number | null
  openExceptions: number
  bookingsToday: number
  byStatus: { status: string; count: number }[]
  exceptions: ExceptionRow[]
}

const utcDay = (iso: string | Date) => (typeof iso === 'string' ? new Date(iso) : iso).toISOString().slice(0, 10)

/**
 * Pure KPI computation.
 * - inTransit: shipments with status in_transit, at_customs or delayed.
 * - onTimePercent: among delivered shipments with a Delivered event and an ETA, share delivered at or before the ETA.
 * - openExceptions: exception events on shipments that are not delivered or cancelled.
 * - bookingsToday: shipments created on the same UTC calendar date as `now` (the simulated clock).
 */
export function computeDashboardMetrics(
  shipments: readonly MockShipment[],
  events: readonly TrackingEvent[],
  now: Date,
): DashboardMetrics {
  const byRef = new Map(shipments.map((s) => [s.reference, s]))

  let judged = 0
  let onTime = 0
  for (const s of shipments) {
    if (s.status !== 'delivered' || !s.eta) continue
    const delivered = events.find((e) => e.trackingNumber === s.reference && e.status === 'delivered')
    if (!delivered) continue
    judged++
    if (Date.parse(delivered.occurredAt) <= Date.parse(s.eta)) onTime++
  }

  const exceptions: ExceptionRow[] = events
    .filter((e) => {
      const s = byRef.get(e.trackingNumber)
      return isExceptionStatus(e.status) && !!s && !CLOSED_STATUSES.includes(s.status)
    })
    .map((e) => ({
      id: e.id,
      reference: e.trackingNumber,
      type: isExceptionStatus(e.status) ? EXCEPTION_LABELS[e.status] : e.status,
      location: e.location,
      occurredAt: e.occurredAt,
    }))
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))

  const today = utcDay(now)
  return {
    inTransit: shipments.filter((s) => IN_TRANSIT_STATUSES.includes(s.status)).length,
    onTimePercent: judged === 0 ? null : Math.round((onTime / judged) * 100),
    openExceptions: exceptions.length,
    bookingsToday: shipments.filter((s) => utcDay(s.createdAt) === today).length,
    byStatus: STATUS_ORDER.map((status) => ({ status, count: shipments.filter((s) => s.status === status).length })),
    exceptions,
  }
}
