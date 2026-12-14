import type { ShipmentRepository, TrackingEvent, TrackingService } from '../adapters'
import { createIdGenerator } from '../mock/idGenerator'
import type { NotificationStore } from '../notifications/notificationStore'
import type { AdvanceableClock } from './clock'
import type { ExceptionType } from './exceptions'
import { DELIVERED_INDEX, SCHEDULE_HOURS, TRACKING_LABELS, TRACKING_SEQUENCE, progressIndex } from './sequence'

export interface TrackingSimulator extends TrackingService {
  /**
   * Advances the clock by `hours` and appends every event that became due, per
   * shipment in sequence order. Returns the number of events added.
   * Throws RangeError unless `hours` is a finite number greater than 0.
   */
  advanceTime(hours: number): Promise<number>
  /** Appends the due events for one shipment (shared code path). Returns events added. */
  processShipment(id: string): Promise<number>
  /**
   * Raises an exception on a shipment: appends one timeline event with the exception type as its
   * status and, when a notification store is configured, one notification for the shipment owner.
   * The shipment's progress is untouched. Unknown, delivered and cancelled shipments are a no-op
   * (returns undefined).
   */
  raiseException(shipmentId: string, type: ExceptionType): Promise<TrackingEvent | undefined>
  /** Discards simulated events and the clock; call together with resetDemoData(). */
  reset(): void
  /** All events in creation order. */
  getAllEvents(): Promise<TrackingEvent[]>
}

export interface TrackingSimulatorOptions {
  clock: AdvanceableClock
  repository: ShipmentRepository
  seed?: number
  /** Receives one notification per raised exception, addressed to the shipment owner. */
  notifications?: NotificationStore
}

const HOUR_MS = 3_600_000

export function createTrackingSimulator({ clock, repository, seed = 7, notifications }: TrackingSimulatorOptions): TrackingSimulator {
  const ids = createIdGenerator(seed, 'evt')
  let events: TrackingEvent[] = []
  const known = new Set<string>() // shipment ids already seeded into `events`

  const eventFor = (reference: string, origin: string, destination: string, createdAt: string, index: number): TrackingEvent => {
    const status = TRACKING_SEQUENCE[index]
    const location = index <= 2 ? origin : index === 3 ? 'In transit' : destination
    return {
      id: ids.next(),
      trackingNumber: reference,
      status,
      location,
      occurredAt: new Date(new Date(createdAt).getTime() + SCHEDULE_HOURS[status] * HOUR_MS).toISOString(),
    }
  }

  // Backfill events for the progress a seeded shipment already has, so it continues from its current status.
  const seedShipments = async () => {
    for (const s of await repository.list()) {
      if (known.has(s.id)) continue
      known.add(s.id)
      const current = progressIndex(s.status)
      if (current === undefined) continue
      for (let i = 0; i <= current; i++) events.push(eventFor(s.reference, s.origin, s.destination, s.createdAt, i))
    }
  }

  const process = async (id: string): Promise<number> => {
    const s = await repository.getById(id)
    if (!s) return 0
    const current = progressIndex(s.status)
    if (current === undefined || current >= DELIVERED_INDEX) return 0 // terminal or not simulated: no write
    const now = clock.now().getTime()
    const created = new Date(s.createdAt).getTime()
    let target = current
    while (target < DELIVERED_INDEX && created + SCHEDULE_HOURS[TRACKING_SEQUENCE[target + 1]] * HOUR_MS <= now) target++
    if (target === current) return 0
    for (let i = current + 1; i <= target; i++) events.push(eventFor(s.reference, s.origin, s.destination, s.createdAt, i))
    await repository.save({ ...s, status: TRACKING_SEQUENCE[target] })
    return target - current
  }

  return {
    async getTrackingEvents(trackingNumber) {
      await seedShipments()
      return events.filter((e) => e.trackingNumber === trackingNumber).map((e) => ({ ...e }))
    },
    async getAllEvents() {
      await seedShipments()
      return events.map((e) => ({ ...e }))
    },
    async advanceTime(hours) {
      if (typeof hours !== 'number' || !Number.isFinite(hours) || hours <= 0) {
        throw new RangeError('hours must be a finite number greater than 0')
      }
      await seedShipments()
      clock.advance(hours)
      let added = 0
      for (const s of await repository.list()) added += await process(s.id)
      return added
    },
    async processShipment(id) {
      await seedShipments()
      return process(id)
    },
    async raiseException(shipmentId, type) {
      await seedShipments()
      const s = await repository.getById(shipmentId)
      if (!s) return undefined
      const current = progressIndex(s.status)
      if (current === undefined || (current >= DELIVERED_INDEX)) return undefined
      // Never earlier than the shipment's latest event, so the exception sorts on top of the timeline.
      const latest = events.reduce((max, e) => (e.trackingNumber === s.reference ? Math.max(max, Date.parse(e.occurredAt)) : max), 0)
      const occurredAt = new Date(Math.max(clock.now().getTime(), latest)).toISOString()
      const event: TrackingEvent = {
        id: ids.next(),
        trackingNumber: s.reference,
        status: type,
        location: current <= 2 ? s.origin : current === 3 ? 'In transit' : s.destination,
        occurredAt,
      }
      events.push(event)
      const ownerUsername = (s as { ownerUsername?: string }).ownerUsername
      if (notifications && ownerUsername) {
        notifications.add({ ownerUsername, shipmentId: s.id, reference: s.reference, type, createdAt: event.occurredAt })
      }
      return { ...event }
    },
    reset() {
      events = []
      known.clear()
      ids.reset()
      clock.reset()
    },
  }
}

export { TRACKING_LABELS }
