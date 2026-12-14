import type { Shipment } from '../adapters'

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
