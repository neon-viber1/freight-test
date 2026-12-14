import { createMockShipmentRepository } from '../mock'
import { createNotificationStore } from '../notifications/notificationStore'
import { createSimulatedClock } from './clock'
import { EXCEPTION_TYPES, isExceptionStatus } from './exceptions'
import { createTrackingSimulator } from './trackingSimulator'

function setup() {
  const clock = createSimulatedClock()
  const repository = createMockShipmentRepository()
  const notifications = createNotificationStore()
  const tracking = createTrackingSimulator({ clock, repository, notifications })
  return { clock, repository, notifications, tracking }
}

describe('raiseException', () => {
  it.each(EXCEPTION_TYPES)('adds one %s event and one owner notification without changing progress', async (type) => {
    const { tracking, repository, notifications, clock } = setup()
    clock.advance(5)
    const before = await tracking.getTrackingEvents('REF-001')
    const status = (await repository.getById('shp-001'))!.status
    const event = await tracking.raiseException('shp-001', type)
    expect(event).toMatchObject({ trackingNumber: 'REF-001', status: type, occurredAt: clock.now().toISOString() })
    const after = await tracking.getTrackingEvents('REF-001')
    expect(after).toHaveLength(before.length + 1)
    expect((await repository.getById('shp-001'))!.status).toBe(status)
    expect(notifications.list('shipper@demo.test')).toHaveLength(1)
    expect(notifications.list('shipper@demo.test')[0]).toMatchObject({ type, shipmentId: 'shp-001', read: false })
    expect(notifications.unreadCount('dispatcher@demo.test')).toBe(0)
  })

  it('does not disturb the normal sequence', async () => {
    const { tracking } = setup()
    await tracking.raiseException('shp-003', 'delay')
    await tracking.advanceTime(1000)
    const statuses = (await tracking.getTrackingEvents('REF-003')).map((e) => e.status)
    expect(statuses.filter((s) => !isExceptionStatus(s))).toEqual([
      'booked', 'picked_up', 'departed_origin', 'in_transit', 'arrived_destination_hub', 'out_for_delivery', 'delivered',
    ])
    expect(statuses.filter(isExceptionStatus)).toEqual(['delay'])
  })

  it.each(['nope', 'shp-007', 'shp-009'])('is a no-op for %s', async (id) => {
    const { tracking, notifications } = setup()
    const before = (await tracking.getAllEvents()).length
    expect(await tracking.raiseException(id, 'delay')).toBeUndefined()
    expect(await tracking.getAllEvents()).toHaveLength(before)
    expect(notifications.unreadCount('shipper@demo.test') + notifications.unreadCount('dispatcher@demo.test')).toBe(0)
  })

  it('works on seeded delayed and at_customs shipments', async () => {
    const { tracking, repository } = setup()
    const list = await repository.list()
    for (const status of ['delayed', 'at_customs']) {
      const s = list.find((x) => x.status === status)!
      expect(await tracking.raiseException(s.id, 'customs_hold')).toBeDefined()
    }
  })

  it('never dates an exception before the shipment\'s latest event, even at the initial clock', async () => {
    const { tracking, notifications } = setup()
    const last = (await tracking.getTrackingEvents('REF-003')).map((e) => e.occurredAt).sort().pop()!
    expect(clock0() < last).toBe(true)
    const event = await tracking.raiseException('shp-003', 'delay')
    expect(event!.occurredAt).toBe(last)
    expect(notifications.list('dispatcher@demo.test').concat(notifications.list('shipper@demo.test'))[0].createdAt).toBe(last)
  })

  it('lists notifications in raise order across shipments with different latest event times', async () => {
    const { tracking, notifications } = setup()
    await tracking.raiseException('shp-003', 'delay') // dated at its later latest event
    await tracking.raiseException('shp-002', 'customs_hold') // earlier latest event, raised later
    const list = notifications.list('dispatcher@demo.test')
    expect(list.map((n) => n.reference)).toEqual(['REF-002', 'REF-003'])
    expect(list[0].createdAt < list[1].createdAt).toBe(true) // event dates differ from raise order
  })
})

const clock0 = () => createSimulatedClock().now().toISOString()
