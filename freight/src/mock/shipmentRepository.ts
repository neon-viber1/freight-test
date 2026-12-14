import type { Clock, Shipment, ShipmentRepository } from '../adapters'
import { shipments as seedShipments } from './fixtures'
import { createIdGenerator } from './idGenerator'
import type { MockShipment } from './types'

export type CreateShipmentInput = Omit<MockShipment, 'id' | 'createdAt'>
export type UpdateShipmentPatch = Partial<Omit<MockShipment, 'id'>>

export interface MockShipmentRepository extends ShipmentRepository {
  list(): Promise<MockShipment[]>
  getById(id: string): Promise<MockShipment | undefined>
  save(shipment: Shipment): Promise<MockShipment>
  create(input: CreateShipmentInput): Promise<MockShipment>
  update(id: string, patch: UpdateShipmentPatch): Promise<MockShipment | undefined>
  resetDemoData(): void
}

export interface MockRepositoryOptions {
  clock?: Clock
  seed?: number
}

export const DEFAULT_SEED = 20260101
const fixedClock: Clock = { now: () => new Date('2026-01-01T00:00:00.000Z') }

export function createMockShipmentRepository(options: MockRepositoryOptions = {}): MockShipmentRepository {
  const clock = options.clock ?? fixedClock
  const ids = createIdGenerator(options.seed ?? DEFAULT_SEED)
  const store = new Map<string, MockShipment>()

  const seed = () => {
    store.clear()
    for (const s of seedShipments) store.set(s.id, structuredClone(s) as MockShipment)
    ids.reset()
  }
  const copy = (s: MockShipment): MockShipment => structuredClone(s)
  seed()

  return {
    async list() {
      return [...store.values()].map(copy)
    },
    async getById(id) {
      const s = store.get(id)
      return s && copy(s)
    },
    async save(shipment) {
      store.set(shipment.id, copy(shipment))
      return copy(shipment)
    },
    async create(input) {
      let id = ids.next()
      while (store.has(id)) id = ids.next()
      const created: MockShipment = { ...structuredClone(input), id, createdAt: clock.now().toISOString() }
      store.set(id, created)
      return copy(created)
    },
    async update(id, patch) {
      const existing = store.get(id)
      if (!existing) return undefined
      const { id: _ignored, ...rest } = patch as UpdateShipmentPatch & { id?: string }
      const updated: MockShipment = { ...existing, ...structuredClone(rest), id }
      store.set(id, updated)
      return copy(updated)
    },
    resetDemoData: seed,
  }
}
