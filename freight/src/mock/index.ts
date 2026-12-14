import { rateCardStore } from './rateCardStore'
import { createMockShipmentRepository } from './shipmentRepository'

export * from './fixtures'
export * from './idGenerator'
export * from './rateCard'
export * from './rateCardStore'
export * from './shipmentRepository'
export type { Carrier, Customer, Location, MockShipment, ServiceLevel } from './types'

/** Shared demo repository instance. */
export const mockShipmentRepository = createMockShipmentRepository()

/** Restores the shared demo repository to its exact seed state. */
export function resetDemoData(): void {
  mockShipmentRepository.resetDemoData()
  rateCardStore.reset()
}
