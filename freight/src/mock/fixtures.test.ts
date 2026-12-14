import { carriers, customers, locations, serviceLevels, shipments } from './fixtures'

describe('fixtures', () => {
  it('has the expected counts', () => {
    expect(carriers).toHaveLength(4)
    expect(locations).toHaveLength(12)
    expect(serviceLevels).toEqual(['Economy', 'Standard', 'Express'])
    expect(shipments).toHaveLength(15)
  })
  it('has unique shipment ids and varied statuses', () => {
    expect(new Set(shipments.map((s) => s.id)).size).toBe(15)
    expect(new Set(shipments.map((s) => s.status)).size).toBeGreaterThanOrEqual(5)
  })
  it('references only fixture entities', () => {
    const names = new Set(locations.map((l) => l.name))
    const carrierIds = new Set(carriers.map((c) => c.id))
    const customerIds = new Set(customers.map((c) => c.id))
    for (const s of shipments) {
      expect(names.has(s.origin)).toBe(true)
      expect(names.has(s.destination)).toBe(true)
      expect(carrierIds.has(s.carrierId!)).toBe(true)
      expect(customerIds.has(s.customerId!)).toBe(true)
      expect(serviceLevels).toContain(s.serviceLevel)
    }
  })
  it('gives every shipment an eta, consignee and owner', () => {
    for (const s of shipments) {
      expect(Number.isNaN(Date.parse(s.eta!))).toBe(false)
      expect(s.consignee).toBeTruthy()
      expect(s.ownerUsername).toBeTruthy()
    }
    expect(shipments.filter((s) => s.ownerUsername === 'shipper@demo.test')).toHaveLength(5)
  })
})
