import type { ShipmentRepository, TrackingEvent, TrackingService } from '../adapters'
import { createIdGenerator } from '../mock/idGenerator'
import type { AdvanceableClock } from './clock'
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
  /** Discards simulated events and the clock; call together with resetDemoData(). */
  reset(): void
  /** All events in creation order. */
  getAllEvents(): Promise<TrackingEvent[]>
}

export interface TrackingSimulatorOptions {
  clock: AdvanceableClock
  repository: ShipmentRepository
  seed?: number
}

const HOUR_MS = 3_600_000

export function createTrackingSimulator({ clock, repository, seed = 7 }: TrackingSimulatorOptions): TrackingSimulator {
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
    reset() {
      events = []
      known.clear()
      ids.reset()
      clock.reset()
    },
  }
}

export { TRACKING_LABELS }
