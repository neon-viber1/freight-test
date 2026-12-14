// All data in this file is synthetic. Names, codes and identifiers are fictional.
import type { Carrier, Customer, Location, MockShipment, ServiceLevel } from './types'

export const carriers: readonly Carrier[] = [
  { id: 'car-01', name: 'Synthetic Freight', code: 'SYF' },
  { id: 'car-02', name: 'Demo Ocean Lines', code: 'DOL' },
  { id: 'car-03', name: 'Example Air Cargo', code: 'EAC' },
  { id: 'car-04', name: 'Sample Rail Logistics', code: 'SRL' },
]

export const locations: readonly Location[] = [
  { id: 'loc-01', name: 'Rotterdam', country: 'NL' },
  { id: 'loc-02', name: 'Hamburg', country: 'DE' },
  { id: 'loc-03', name: 'Antwerp', country: 'BE' },
  { id: 'loc-04', name: 'Le Havre', country: 'FR' },
  { id: 'loc-05', name: 'Valencia', country: 'ES' },
  { id: 'loc-06', name: 'Genoa', country: 'IT' },
  { id: 'loc-07', name: 'Piraeus', country: 'GR' },
  { id: 'loc-08', name: 'Gdansk', country: 'PL' },
  { id: 'loc-09', name: 'Felixstowe', country: 'GB' },
  { id: 'loc-10', name: 'Gothenburg', country: 'SE' },
  { id: 'loc-11', name: 'Lisbon', country: 'PT' },
  { id: 'loc-12', name: 'Marseille', country: 'FR' },
]

export const serviceLevels: readonly ServiceLevel[] = ['Economy', 'Standard', 'Express']

export const customers: readonly Customer[] = [
  { id: 'cus-01', name: 'Example Imports Ltd' },
  { id: 'cus-02', name: 'Demo Traders BV' },
  { id: 'cus-03', name: 'Sample Goods GmbH' },
]

type Row = [string, string, string, ServiceLevel, string, string, string]
// [status, origin, destination, level, carrierId, customerId, createdAt]
const rows: Row[] = [
  ['created', 'Rotterdam', 'Hamburg', 'Economy', 'car-01', 'cus-01', '2026-01-02T08:00:00.000Z'],
  ['booked', 'Antwerp', 'Valencia', 'Standard', 'car-02', 'cus-02', '2026-01-03T09:30:00.000Z'],
  ['in_transit', 'Hamburg', 'Gdansk', 'Express', 'car-03', 'cus-03', '2026-01-04T10:15:00.000Z'],
  ['in_transit', 'Le Havre', 'Genoa', 'Standard', 'car-04', 'cus-01', '2026-01-05T11:00:00.000Z'],
  ['at_customs', 'Felixstowe', 'Rotterdam', 'Economy', 'car-02', 'cus-02', '2026-01-06T07:45:00.000Z'],
  ['delayed', 'Piraeus', 'Marseille', 'Standard', 'car-01', 'cus-03', '2026-01-07T13:20:00.000Z'],
  ['delivered', 'Gothenburg', 'Hamburg', 'Express', 'car-03', 'cus-01', '2026-01-08T14:00:00.000Z'],
  ['delivered', 'Lisbon', 'Antwerp', 'Economy', 'car-02', 'cus-02', '2026-01-09T15:10:00.000Z'],
  ['cancelled', 'Genoa', 'Piraeus', 'Standard', 'car-04', 'cus-03', '2026-01-10T16:30:00.000Z'],
  ['booked', 'Valencia', 'Lisbon', 'Economy', 'car-01', 'cus-01', '2026-01-11T08:40:00.000Z'],
  ['created', 'Gdansk', 'Gothenburg', 'Express', 'car-03', 'cus-02', '2026-01-12T09:05:00.000Z'],
  ['in_transit', 'Marseille', 'Le Havre', 'Standard', 'car-04', 'cus-03', '2026-01-13T10:50:00.000Z'],
  ['at_customs', 'Rotterdam', 'Felixstowe', 'Express', 'car-03', 'cus-01', '2026-01-14T12:25:00.000Z'],
  ['delayed', 'Hamburg', 'Piraeus', 'Economy', 'car-02', 'cus-02', '2026-01-15T13:35:00.000Z'],
  ['delivered', 'Antwerp', 'Genoa', 'Standard', 'car-01', 'cus-03', '2026-01-16T14:45:00.000Z'],
]

const DAY_MS = 24 * 60 * 60 * 1000

export const shipments: readonly MockShipment[] = rows.map(
  ([status, origin, destination, serviceLevel, carrierId, customerId, createdAt], i) => {
    const n = String(i + 1).padStart(3, '0')
    // Synthetic ETA: 3, 6 or 9 days after creation, so several rows land on the same date.
    const eta = new Date(Date.parse(createdAt) + (3 + (i % 3) * 3) * DAY_MS).toISOString()
    const consignee = customers.find((c) => c.id === customerId)?.name
    const ownerUsername = customerId === 'cus-01' ? 'shipper@demo.test' : 'dispatcher@demo.test'
    return {
      id: `shp-${n}`, reference: `REF-${n}`, origin, destination, status, createdAt,
      carrierId, serviceLevel, customerId, eta, consignee, ownerUsername,
    }
  },
)
