export type Status = 'draft' | 'booked' | 'in_transit' | 'delivered' | 'cancelled'

export const STATUSES: readonly Status[] = ['draft', 'booked', 'in_transit', 'delivered', 'cancelled']

export interface Address {
  street: string
  city: string
  postalCode: string
  country: string // ISO 3166-1 alpha-2
}

export interface Party {
  name: string
  address: Address
  email?: string
}

export interface Package {
  lengthCm: number
  widthCm: number
  heightCm: number
  weightKg: number
}

export interface Shipment {
  id: string
  reference: string
  origin: Party
  destination: Party
  packages: Package[]
  status: Status
  createdAt: string // ISO timestamp
}

export interface Booking {
  id: string
  shipmentId: string
  shipment: Shipment
  requestedPickupAt: string // ISO timestamp
  status: Status
}

export interface FieldError {
  field: string
  message: string
}

export interface ValidationResult {
  valid: boolean
  errors: FieldError[]
}
