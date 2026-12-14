import type {
  Clock,
  Quote,
  QuoteService,
  Shipment,
  ShipmentRepository,
  TrackingService,
} from './index'

const shipment: Shipment = {
  id: 'shp-001',
  reference: 'REF-001',
  origin: 'Rotterdam',
  destination: 'Hamburg',
  status: 'created',
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('adapter interfaces', () => {
  it('can be implemented by in-memory objects', async () => {
    const clock: Clock = { now: () => new Date('2026-01-01T00:00:00.000Z') }
    const repo: ShipmentRepository = {
      list: async () => [shipment],
      getById: async (id) => (id === shipment.id ? shipment : undefined),
      save: async (s) => s,
    }
    const quote: Quote = {
      id: 'q-1',
      carrier: 'Synthetic Freight',
      price: { minor: 12500, currency: 'EUR' },
      estimatedDeliveryAt: '2026-01-05T00:00:00.000Z',
    }
    const quotes: QuoteService = { getQuotes: async () => [quote] }
    const tracking: TrackingService = {
      getTrackingEvents: async (trackingNumber) => [
        { id: 'ev-1', trackingNumber, status: 'created', location: 'Rotterdam', occurredAt: clock.now().toISOString() },
      ],
    }

    expect(clock.now().toISOString()).toBe('2026-01-01T00:00:00.000Z')
    expect(await repo.list()).toEqual([shipment])
    expect(await repo.getById('nope')).toBeUndefined()
    expect(await repo.save(shipment)).toBe(shipment)
    expect(await quotes.getQuotes({ origin: 'a', destination: 'b', weightKg: 1 })).toEqual([quote])
    expect((await tracking.getTrackingEvents('TRK1'))[0].trackingNumber).toBe('TRK1')
  })

  it('has a type-only index module that loads', async () => {
    const mod = await import('./index')
    expect(Object.keys(mod)).toEqual([])
  })
})
