import { createMockAddressBookRepository, mockAddressBookRepository, resetDemoData, type AddressInput } from './index'

const A = 'shipper@demo.test'
const B = 'dispatcher@demo.test'
const valid: AddressInput = {
  label: 'Dock 5',
  kind: 'consignee',
  name: 'Acme Ltd',
  address: { street: '5 Dock St', city: 'Leeds', postalCode: 'LS1 4AB', country: 'GB' },
}

describe('address book repository', () => {
  it('lists only the owner’s seeded addresses', async () => {
    const repo = createMockAddressBookRepository()
    const a = await repo.list(A)
    const b = await repo.list(B)
    expect(a).toHaveLength(2)
    expect(b).toHaveLength(1)
    expect(a.every((x) => x.ownerId === A)).toBe(true)
    expect(await repo.list('nobody@demo.test')).toEqual([])
  })

  it('creates, gets, updates and deletes', async () => {
    const repo = createMockAddressBookRepository()
    const c = await repo.create(A, valid)
    if (!c.ok) throw new Error('expected ok')
    expect(c.value.ownerId).toBe(A)
    expect((await repo.getById(A, c.value.id))?.label).toBe('Dock 5')
    const u = await repo.update(A, c.value.id, { label: 'Dock 6', address: { ...valid.address, city: 'York' } })
    expect(u).toMatchObject({ ok: true, value: { label: 'Dock 6', id: c.value.id, ownerId: A } })
    expect((await repo.getById(A, c.value.id))?.address.city).toBe('York')
    expect(await repo.delete(A, c.value.id)).toBe(true)
    expect(await repo.getById(A, c.value.id)).toBeUndefined()
    expect(await repo.delete(A, c.value.id)).toBe(false)
  })

  it('does not let another user get, update or delete', async () => {
    const repo = createMockAddressBookRepository()
    const [mine] = await repo.list(A)
    expect(await repo.getById(B, mine.id)).toBeUndefined()
    expect(await repo.update(B, mine.id, { label: 'Hijack' })).toBeUndefined()
    expect(await repo.delete(B, mine.id)).toBe(false)
    expect(await repo.getById(A, mine.id)).toEqual(mine)
  })

  it('ignores id and ownerId in a patch', async () => {
    const repo = createMockAddressBookRepository()
    const [mine] = await repo.list(A)
    const r = await repo.update(A, mine.id, { id: 'x', ownerId: B } as never)
    expect(r).toMatchObject({ ok: true, value: { id: mine.id, ownerId: A } })
  })

  it.each([
    ['postal code 12$45', { address: { ...valid.address, postalCode: '12$45' } }, 'address.postalCode'],
    ['blank street', { address: { ...valid.address, street: ' ' } }, 'address.street'],
    ['blank label', { label: '  ' }, 'label'],
    ['blank name', { name: '' }, 'name'],
    ['bad kind', { kind: 'other' as never }, 'kind'],
  ])('rejects %s on create and update and stores nothing', async (_n, bad, field) => {
    const repo = createMockAddressBookRepository()
    const created = await repo.create(A, { ...valid, ...bad })
    expect(created.ok).toBe(false)
    if (!created.ok) expect(created.errors.map((e) => e.field)).toContain(field)
    expect(await repo.list(A)).toHaveLength(2)

    const [mine] = await repo.list(A)
    const updated = await repo.update(A, mine.id, bad)
    expect(updated?.ok).toBe(false)
    if (updated && !updated.ok) expect(updated.errors.map((e) => e.field)).toContain(field)
    expect(await repo.getById(A, mine.id)).toEqual(mine)
  })

  it('returns copies that cannot mutate the store', async () => {
    const repo = createMockAddressBookRepository()
    const [first] = await repo.list(A)
    first.label = 'changed'
    first.address.city = 'changed'
    const again = await repo.getById(A, first.id)
    expect(again?.label).not.toBe('changed')
    expect(again?.address.city).not.toBe('changed')
  })

  it('resets to the seed state and id sequence', async () => {
    const repo = createMockAddressBookRepository()
    const before = await repo.list(A)
    const c1 = await repo.create(A, valid)
    await repo.delete(A, before[0].id)
    repo.resetDemoData()
    expect(await repo.list(A)).toEqual(before)
    const c2 = await repo.create(A, valid)
    expect(c2).toEqual(c1)
  })

  it('resetDemoData() also resets the shared address book', async () => {
    const [first] = await mockAddressBookRepository.list(A)
    await mockAddressBookRepository.delete(A, first.id)
    resetDemoData()
    expect(await mockAddressBookRepository.getById(A, first.id)).toEqual(first)
  })
})
