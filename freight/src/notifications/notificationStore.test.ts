import { createNotificationStore } from './notificationStore'

const base = { shipmentId: 'shp-001', reference: 'REF-001' }
function filled() {
  const store = createNotificationStore()
  store.add({ ...base, ownerUsername: 'shipper@demo.test', type: 'delay', createdAt: '2026-01-01T00:00:00.000Z' })
  store.add({ ...base, ownerUsername: 'shipper@demo.test', type: 'customs_hold', createdAt: '2026-01-02T00:00:00.000Z' })
  store.add({ shipmentId: 'shp-002', reference: 'REF-002', ownerUsername: 'dispatcher@demo.test', type: 'delay', createdAt: '2026-01-03T00:00:00.000Z' })
  return store
}

describe('notification store', () => {
  it('counts unread per owner', () => {
    const store = filled()
    expect(store.unreadCount('shipper@demo.test')).toBe(2)
    expect(store.unreadCount('dispatcher@demo.test')).toBe(1)
  })

  it('markRead decrements; another owner id is a no-op', () => {
    const store = filled()
    const [first] = store.list('shipper@demo.test')
    store.markRead('dispatcher@demo.test', first.id)
    expect(store.unreadCount('shipper@demo.test')).toBe(2)
    store.markRead('shipper@demo.test', first.id)
    expect(store.unreadCount('shipper@demo.test')).toBe(1)
  })

  it('markAllRead only affects the owner and notifies subscribers', () => {
    const store = filled()
    const listener = vi.fn()
    const off = store.subscribe(listener)
    store.markAllRead('shipper@demo.test')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(store.unreadCount('shipper@demo.test')).toBe(0)
    expect(store.unreadCount('dispatcher@demo.test')).toBe(1)
    off()
    store.markAllRead('dispatcher@demo.test')
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('lists newest first and filters by type', () => {
    const store = filled()
    expect(store.list('shipper@demo.test').map((n) => n.type)).toEqual(['customs_hold', 'delay'])
    expect(store.list('shipper@demo.test', { type: 'delay' })).toHaveLength(1)
    expect(store.list('shipper@demo.test')[0].message).toBe('Customs hold on REF-001')
  })

  it('orders by raise order, not by createdAt', () => {
    const store = createNotificationStore()
    store.add({ ...base, ownerUsername: 'shipper@demo.test', type: 'delay', createdAt: '2026-01-09T00:00:00.000Z' })
    store.add({ shipmentId: 'shp-004', reference: 'REF-004', ownerUsername: 'shipper@demo.test', type: 'customs_hold', createdAt: '2026-01-02T00:00:00.000Z' })
    expect(store.list('shipper@demo.test').map((n) => n.reference)).toEqual(['REF-004', 'REF-001'])
  })

  it('reset clears everything', () => {
    const store = filled()
    store.reset()
    expect(store.list('shipper@demo.test')).toEqual([])
    expect(store.unreadCount('dispatcher@demo.test')).toBe(0)
  })
})
