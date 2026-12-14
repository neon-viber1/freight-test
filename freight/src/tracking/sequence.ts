/** The fixed tracking sequence. A shipment only ever moves forward one step at a time. */
export const TRACKING_SEQUENCE = [
  'booked',
  'picked_up',
  'departed_origin',
  'in_transit',
  'arrived_destination_hub',
  'out_for_delivery',
  'delivered',
] as const

export type TrackingStatus = (typeof TRACKING_SEQUENCE)[number]

export const TRACKING_LABELS: Record<TrackingStatus, string> = {
  booked: 'Booked',
  picked_up: 'Picked up',
  departed_origin: 'Departed origin',
  in_transit: 'In transit',
  arrived_destination_hub: 'Arrived destination hub',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
}

/**
 * Cumulative hours after the shipment's `createdAt` (its booking time) at which
 * each status becomes due. Event timestamps are `createdAt + offset`, never the
 * time of the call, so the same inputs always yield the same events.
 */
export const SCHEDULE_HOURS: Record<TrackingStatus, number> = {
  booked: 0,
  picked_up: 4,
  departed_origin: 8,
  in_transit: 24,
  arrived_destination_hub: 72,
  out_for_delivery: 80,
  delivered: 90,
}

export const DELIVERED_INDEX = TRACKING_SEQUENCE.length - 1

/**
 * Index in TRACKING_SEQUENCE a stored shipment status corresponds to, -1 when the
 * shipment has no tracking progress yet, or undefined when it is outside the
 * simulation (for example cancelled).
 */
export function progressIndex(status: string): number | undefined {
  const index = (TRACKING_SEQUENCE as readonly string[]).indexOf(status)
  if (index >= 0) return index
  switch (status) {
    case 'created':
      return -1
    case 'delayed':
      return TRACKING_SEQUENCE.indexOf('in_transit')
    case 'at_customs':
      return TRACKING_SEQUENCE.indexOf('arrived_destination_hub')
    default:
      return undefined
  }
}
