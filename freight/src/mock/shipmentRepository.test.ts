import type { Clock } from '../adapters'
import { createMockShipmentRepository, mockShipmentRepository, resetDemoData } from './index'

const clock: Clock = { now: () => new Date('2030-05-06T07:08:09.000Z') }
const input = { reference: 'REF-NEW', origin: 'Rotterdam', destination: 'Hamburg', status: 'created' }

describe('mock shipment repository', () => {
  it('lists the 15 seeded shipments', async () => {
    expect(await createMockShipmentRepository().list()).toHaveLength(15)
  })

  it('gets by id, undefined on miss', async () => {
    const repo = createMockShipmentRepository()
    expect((await repo.getById('shp-001'))?.reference).toBe('REF-001')
    expect(await repo.getById('nope')).toBeUndefined()
  })

  it('creates with deterministic id and clock createdAt', async () => {
    const a = createMockShipmentRepository({ clock })
    const b = createMockShipmentRepository({ clock })
    const created = await a.create(input)
    expect(created.id).toBe((await b.create(input)).id)
    expect(created.id).toMatch(/^shp-[0-9a-f]{8}$/)
    expect(created.createdAt).toBe('2030-05-06T07:08:09.000Z')
    expect(await a.list()).toHaveLength(16)
    expect(await a.getById(created.id)).toEqual(created)
  })

  it('updates by merging, keeping the id', async () => {
    const repo = createMockShipmentRepository()
    const updated = await repo.update('shp-001', { status: 'delivered', id: 'other' } as never)
    expect(updated?.id).toBe('shp-001')
    expect(updated?.status).toBe('delivered')
    expect(updated?.reference).toBe('REF-001')
    expect((await repo.getById('shp-001'))?.status).toBe('delivered')
    expect(await repo.getById('other')).toBeUndefined()
  })

  it('returns undefined when updating an unknown id without adding it', async () => {
    const repo = createMockShipmentRepository()
    expect(await repo.update('nope', { status: 'x' })).toBeUndefined()
    expect(await repo.list()).toHaveLength(15)
  })

  it('saves as upsert', async () => {
    const repo = createMockShipmentRepository()
    const s = { id: 'shp-x', reference: 'R', origin: 'a', destination: 'b', status: 's', createdAt: 't' }
    await repo.save(s)
    expect(await repo.list()).toHaveLength(16)
    await repo.save({ ...s, status: 'z' })
    expect(await repo.list()).toHaveLength(16)
    expect((await repo.getById('shp-x'))?.status).toBe('z')
  })

  it('does not expose internal state', async () => {
    const repo = createMockShipmentRepository()
    ;(await repo.list())[0].status = 'hacked'
    ;(await repo.getById('shp-002'))!.status = 'hacked'
    const c = await repo.create(input)
    c.status = 'hacked'
    const u = (await repo.update('shp-003', { status: 'delayed' }))!
    u.status = 'hacked'
    expect((await repo.getById('shp-001'))?.status).toBe('created')
    expect((await repo.getById('shp-002'))?.status).toBe('booked')
    expect((await repo.getById(c.id))?.status).toBe('created')
    expect((await repo.getById('shp-003'))?.status).toBe('delayed')
  })

  it('resetDemoData restores the exact seed state and id sequence', async () => {
    const repo = createMockShipmentRepository({ clock })
    const snapshot = structuredClone(await repo.list())
    const firstId = (await repo.create(input)).id
    await repo.update('shp-001', { status: 'cancelled' })
    await repo.save({ id: 'shp-extra', reference: 'R', origin: 'a', destination: 'b', status: 's', createdAt: 't' })
    ;(await repo.list())[1].status = 'hacked'
    repo.resetDemoData()
    expect(await repo.list()).toEqual(snapshot)
    expect((await repo.create(input)).id).toBe(firstId)
    expect(firstId).toBe((await createMockShipmentRepository({ clock }).create(input)).id)
  })

  it('resets the shared singleton', async () => {
    const snapshot = structuredClone(await mockShipmentRepository.list())
    const firstId = (await mockShipmentRepository.create(input)).id
    await mockShipmentRepository.update('shp-001', { status: 'cancelled' })
    resetDemoData()
    expect(await mockShipmentRepository.list()).toEqual(snapshot)
    expect((await mockShipmentRepository.create(input)).id).toBe(firstId)
    resetDemoData()
  })
})
