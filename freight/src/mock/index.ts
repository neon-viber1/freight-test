import { rateCardStore } from './rateCardStore'
import { createMockAddressBookRepository } from './addressBookRepository'
import { createMockShipmentRepository } from './shipmentRepository'
import { createMockBookingRepository } from './bookingRepository'

export * from './fixtures'
export * from './idGenerator'
export * from './addressBookRepository'
export * from './rateCard'
export * from './rateCardStore'
export * from './shipmentRepository'
export * from './bookingRepository'
export { ADDRESS_KINDS } from './types'
export type { AddressKind, SavedAddress, Carrier, Customer, Location, MockShipment, ServiceLevel } from './types'

/** Shared demo repository instance. */
export const mockShipmentRepository = createMockShipmentRepository()

/** Shared demo bookings. References restart at FRT-000001 on reset. */
export const mockBookingRepository = createMockBookingRepository()

/** Shared demo address book. Every call is scoped by the signed-in user's username. */
export const mockAddressBookRepository = createMockAddressBookRepository()

/** Restores the shared demo repository to its exact seed state. */
export function resetDemoData(): void {
  mockShipmentRepository.resetDemoData()
  rateCardStore.reset()
  mockAddressBookRepository.resetDemoData()
  mockBookingRepository.resetDemoData()
}
