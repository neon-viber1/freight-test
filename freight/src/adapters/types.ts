/** Money in integer minor units (e.g. cents). All data is synthetic. */
export interface Money {
  minor: number
  currency: 'EUR'
}

export interface Shipment {
  id: string
  reference: string
  origin: string
  destination: string
  status: string
  createdAt: string // ISO timestamp
}

export interface QuoteRequest {
  origin: string
  destination: string
  weightKg: number
}

export interface Quote {
  id: string
  carrier: string
  price: Money
  estimatedDeliveryAt: string // ISO timestamp
}

export interface TrackingEvent {
  id: string
  trackingNumber: string
  status: string
  location: string
  occurredAt: string // ISO timestamp
}
