import { createMockShipmentRepository } from '../mock'
import { createSimulatedClock } from './clock'
import { TRACKING_SEQUENCE } from './sequence'
import { createTrackingSimulator } from './trackingSimulator'

function setup() {
  const clock = createSimulatedClock() // fake clock: starts 2026-01-01T00:00Z, moves only via advance()
  const repository = createMockShipmentRepository()
  const save = vi.spyOn(repository, 'save')
  const tracking = createTrackingSimulator({ clock, repository })
  return { clock, repository, save, tracking }
}
const statuses = async (t: ReturnType<typeof setup>['tracking'], ref: string) => (await t.getTrackingEvents(ref)).map((e) => e.status)

// shp-001: status 'created', createdAt 2026-01-02T08:00Z (REF-001)
const BOOKED_AT = Date.parse('2026-01-02T08:00:00.000Z')
const toBooked = (hoursFromStart: number) => hoursFromStart // helper for readability
const HOURS_TO_CREATED = (BOOKED_AT - Date.parse('2026-01-01T00:00:00.000Z')) / 3_600_000 // 32

describe('TrackingService simulator', () => {
  it('(a) a small advance crossing one threshold adds one event', async () => {
    const { tracking, repository } = setup()
    await tracking.advanceTime(toBooked(HOURS_TO_CREATED)) // booking time reached
    expect(await statuses(tracking, 'REF-001')).toEqual(['booked'])
    expect((await repository.getById('shp-001'))?.status).toBe('booked')
  })

  it('(b) a large advance crosses several thresholds, in order, timestamps from booking time', async () => {
    const { tracking } = setup()
    await tracking.advanceTime(HOURS_TO_CREATED + 30)
    const events = await tracking.getTrackingEvents('REF-001')
    expect(events.map((e) => e.status)).toEqual(['booked', 'picked_up', 'departed_origin', 'in_transit'])
    expect(events.map((e) => e.occurredAt)).toEqual([
      '2026-01-02T08:00:00.000Z',
      '2026-01-02T12:00:00.000Z',
      '2026-01-02T16:00:00.000Z',
      '2026-01-03T08:00:00.000Z',
    ])
  })

  it('(c) repeated advances never repeat or skip a state', async () => {
    const { tracking } = setup()
    for (let i = 0; i < 20; i++) await tracking.advanceTime(24)
    for (const ref of ['REF-001', 'REF-002', 'REF-010']) {
      const s = await statuses(tracking, ref)
      expect(s.length).toBeGreaterThan(0)
      expect(s).toEqual(TRACKING_SEQUENCE.slice(0, s.length))
    }
    const all = await tracking.getAllEvents()
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length)
  })

  it('(d) an advance crossing no threshold adds nothing and does not write', async () => {
    const { tracking, save } = setup()
    expect(await tracking.advanceTime(1)).toBe(0)
    expect(save).not.toHaveBeenCalled()
  })

  it('(e) a mid-sequence shipment continues without re-adding earlier events', async () => {
    const { tracking } = setup()
    // shp-003: in_transit, created 2026-01-04T10:15Z -> next, arrived_destination_hub at +72h
    expect(await statuses(tracking, 'REF-003')).toEqual(['booked', 'picked_up', 'departed_origin', 'in_transit'])
    await tracking.advanceTime(24 * 3 + 10 + 24 * 3) // clock at 2026-01-07T00:00Z, before 2026-01-07T10:15Z
    expect(await statuses(tracking, 'REF-003')).toHaveLength(4)
    await tracking.advanceTime(1)
    expect(await statuses(tracking, 'REF-003')).toEqual([
      'booked', 'picked_up', 'departed_origin', 'in_transit', 'arrived_destination_hub',
    ])
  })

  it('(f) delivered shipments are a no-op with no repository write', async () => {
    const { tracking, save } = setup()
    const before = await tracking.getTrackingEvents('REF-007') // seeded delivered
    expect(before).toHaveLength(7)
    expect(await tracking.processShipment('shp-007')).toBe(0)
    await tracking.advanceTime(24 * 400)
    expect(await tracking.getTrackingEvents('REF-007')).toEqual(before)
    expect(save.mock.calls.some(([s]) => s.id === 'shp-007')).toBe(false)
  })

  it('(g) advancing far past Delivered ends exactly at Delivered', async () => {
    const { tracking, repository } = setup()
    await tracking.advanceTime(24 * 400)
    expect(await statuses(tracking, 'REF-001')).toEqual([...TRACKING_SEQUENCE])
    expect((await repository.getById('shp-001'))?.status).toBe('delivered')
    const count = (await tracking.getAllEvents()).length
    expect(await tracking.advanceTime(24)).toBe(0)
    expect((await tracking.getAllEvents()).length).toBe(count)
  })

  it('(h) reset restores the seed state and a fresh run reproduces identical events', async () => {
    const { tracking, repository, clock } = setup()
    const seedEvents = await tracking.getAllEvents()
    await tracking.advanceTime(24 * 10)
    const firstRun = await tracking.getAllEvents()
    repository.resetDemoData()
    tracking.reset()
    expect(clock.now().toISOString()).toBe('2026-01-01T00:00:00.000Z')
    expect(await tracking.getAllEvents()).toEqual(seedEvents)
    await tracking.advanceTime(24 * 10)
    expect(await tracking.getAllEvents()).toEqual(firstRun)
  })

  it('(i) rejects invalid hours without touching the clock', async () => {
    const { tracking, clock } = setup()
    for (const bad of [0, -1, NaN, Infinity, -Infinity, '5' as unknown as number]) {
      await expect(tracking.advanceTime(bad)).rejects.toThrow(RangeError)
    }
    expect(clock.now().toISOString()).toBe('2026-01-01T00:00:00.000Z')
  })

  it('does not simulate cancelled shipments', async () => {
    const { tracking } = setup()
    await tracking.advanceTime(24 * 400)
    expect(await tracking.getTrackingEvents('REF-009')).toEqual([])
  })
})
