import type { Clock } from '../adapters'
import { formatBookingReference } from '../domain'
import type { BookingRecord } from '../domain'
import { createIdGenerator } from './idGenerator'

export type CreateBookingInput = Omit<BookingRecord, 'id' | 'reference' | 'createdAt' | 'status'>

export type UpdateBookingPatch = Partial<Omit<BookingRecord, 'id' | 'reference' | 'createdAt'>>

export interface MockBookingRepository {
  list(): Promise<BookingRecord[]>
  getById(id: string): Promise<BookingRecord | undefined>
  getByShipmentId(shipmentId: string): Promise<BookingRecord | undefined>
  /** Replaces the given fields of a stored booking. Id and reference never change. */
  update(id: string, patch: UpdateBookingPatch): Promise<BookingRecord | undefined>
  getByReference(reference: string): Promise<BookingRecord | undefined>
  /** Allocates the next reference (FRT-000001, FRT-000002, ...) and stores a Confirmed booking. Prices are copied by value. */
  create(input: CreateBookingInput): Promise<BookingRecord>
  /** Clears all bookings and restarts the reference sequence at FRT-000001. */
  resetDemoData(): void
}

const fixedClock: Clock = { now: () => new Date('2026-01-01T00:00:00.000Z') }

/** The seed holds no bookings, so the sequence starts at 1 after every reset. */
export function createMockBookingRepository(options: { clock?: Clock } = {}): MockBookingRepository {
  const clock = options.clock ?? fixedClock
  const ids = createIdGenerator(20260102, 'bkg')
  const store = new Map<string, BookingRecord>()
  let sequence = 0
  const copy = (b: BookingRecord): BookingRecord => structuredClone(b)

  return {
    async list() {
      return [...store.values()].map(copy)
    },
    async getById(id) {
      const b = store.get(id)
      return b && copy(b)
    },
    async getByReference(reference) {
      for (const b of store.values()) if (b.reference === reference) return copy(b)
      return undefined
    },
    async getByShipmentId(shipmentId) {
      for (const b of store.values()) if (b.shipmentId === shipmentId) return copy(b)
      return undefined
    },
    async update(id, patch) {
      const existing = store.get(id)
      if (!existing) return undefined
      const updated: BookingRecord = { ...existing, ...structuredClone(patch) }
      store.set(id, updated)
      return copy(updated)
    },
    async create(input) {
      sequence += 1
      const booking: BookingRecord = {
        ...structuredClone(input),
        id: ids.next(),
        reference: formatBookingReference(sequence),
        status: 'Confirmed',
        createdAt: clock.now().toISOString(),
      }
      store.set(booking.id, booking)
      return copy(booking)
    },
    resetDemoData() {
      store.clear()
      sequence = 0
      ids.reset()
    },
  }
}
