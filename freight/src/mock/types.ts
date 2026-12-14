import type { Shipment } from '../adapters'
import type { Address } from '../domain'

export type ServiceLevel = 'Economy' | 'Standard' | 'Express'

export interface Carrier {
  id: string
  name: string
  code: string
}

export interface Location {
  id: string
  name: string
  country: string
}

export interface Customer {
  id: string
  name: string
}

export interface MockShipment extends Shipment {
  carrierId?: string
  serviceLevel?: ServiceLevel
  customerId?: string
  eta?: string // ISO timestamp
  consignee?: string
  ownerUsername?: string
}

export type AddressKind = 'consignee' | 'pickup'

export const ADDRESS_KINDS: readonly AddressKind[] = ['consignee', 'pickup']

/** A consignee or pickup location saved by one user. ownerId is SessionUser.username. */
export interface SavedAddress {
  id: string
  ownerId: string
  kind: AddressKind
  label: string
  name: string
  address: Address
}
