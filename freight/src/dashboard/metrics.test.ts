import { mockShipmentRepository } from '../mock'
import { demoClock, demoTracking, resetDemo } from '../tracking'
import { computeDashboardMetrics } from './metrics'

const compute = async () =>
  computeDashboardMetrics(await mockShipmentRepository.list(), await demoTracking.getAllEvents(), demoClock.now())

beforeEach(() => resetDemo())

describe('computeDashboardMetrics', () => {
  it('matches the seed', async () => {
    const m = await compute()
    expect(Object.fromEntries(m.byStatus.map((b) => [b.status, b.count]))).toEqual({
      created: 2, booked: 2, in_transit: 3, at_customs: 2, delayed: 2, delivered: 3, cancelled: 1,
    })
    expect(m.byStatus.reduce((n, b) => n + b.count, 0)).toBe(15)
    expect(m.inTransit).toBe(7)
    expect(m.openExceptions).toBe(0)
    expect(m.exceptions).toEqual([])
    expect(m.bookingsToday).toBe(0)
  })

  it('derives on-time from Delivered event time vs ETA', async () => {
    const shipments = await mockShipmentRepository.list()
    const events = await demoTracking.getAllEvents()
    const delivered = shipments.filter((s) => s.status === 'delivered')
    const onTime = delivered.filter((s) => {
      const ev = events.find((e) => e.trackingNumber === s.reference && e.status === 'delivered')!
      return Date.parse(ev.occurredAt) <= Date.parse(s.eta!)
    })
    expect(delivered.map((s) => s.reference)).toEqual(['REF-007', 'REF-008', 'REF-015'])
    expect(onTime.map((s) => s.reference)).toEqual(['REF-008', 'REF-015'])
    expect((await compute()).onTimePercent).toBe(67)
  })

  it('counts a raised exception on an in-flight shipment, and ignores delivered ones', async () => {
    const list = await mockShipmentRepository.list()
    const flying = list.find((s) => s.status === 'in_transit')!
    const done = list.find((s) => s.status === 'delivered')!
    await demoTracking.raiseException(done.id, 'delay')
    expect((await compute()).openExceptions).toBe(0)
    await demoTracking.raiseException(flying.id, 'customs_hold')
    const m = await compute()
    expect(m.openExceptions).toBe(1)
    expect(m.exceptions[0]).toMatchObject({ reference: flying.reference, type: 'Customs hold' })
  })

  it('sorts exceptions newest first', async () => {
    const list = await mockShipmentRepository.list()
    const [a, b] = list.filter((s) => s.status === 'in_transit')
    await demoTracking.raiseException(a.id, 'delay')
    await demoTracking.advanceTime(1)
    await demoTracking.raiseException(b.id, 'delay')
    const refs = (await compute()).exceptions.map((e) => e.reference)
    expect(refs[0]).toBe(b.reference)
    expect(refs).toContain(a.reference)
  })

  it('counts bookings on the injected UTC day only', async () => {
    const shipments = await mockShipmentRepository.list()
    expect(computeDashboardMetrics(shipments, [], new Date('2026-01-02T23:59:00Z')).bookingsToday).toBe(1)
    expect(computeDashboardMetrics(shipments, [], new Date('2026-03-01T00:00:00Z')).bookingsToday).toBe(0)
  })

  it('has no on-time value without delivered shipments and does not mutate inputs', () => {
    const shipments = [{ id: 's', reference: 'R', origin: 'a', destination: 'b', status: 'booked', createdAt: '2026-01-01T00:00:00Z' }]
    const copy = JSON.stringify(shipments)
    const m = computeDashboardMetrics(shipments, [], new Date())
    expect(m.onTimePercent).toBeNull()
    expect(JSON.stringify(shipments)).toBe(copy)
  })
})
