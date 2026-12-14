import { shipments } from '../mock'
import type { SessionUser } from '../auth'
import { DEFAULT_QUERY, parseQuery, runQuery, serializeQuery, type ShipmentQuery } from './query'

const shipper: SessionUser = { username: 'shipper@demo.test', displayName: 'Sam', role: 'Shipper' }
const dispatcher: SessionUser = { username: 'dispatcher@demo.test', displayName: 'Dana', role: 'Dispatcher' }
const q = (p: Partial<ShipmentQuery> = {}): ShipmentQuery => ({ ...DEFAULT_QUERY, ...p })
const refs = (r: ReturnType<typeof runQuery>) => r.rows.map((s) => s.reference)

describe('runQuery', () => {
  it('scopes by role', () => {
    expect(refs(runQuery(shipments, shipper, q()))).toEqual(['REF-001', 'REF-004', 'REF-007', 'REF-010', 'REF-013'])
    const d = runQuery(shipments, dispatcher, q())
    expect(d.total).toBe(15)
    expect(d.rows).toHaveLength(10)
  })
  it('never lets a shipper reach other owners via search', () => {
    expect(runQuery(shipments, shipper, q({ q: 'REF-002' })).total).toBe(0)
    expect(runQuery(shipments, shipper, q({ q: 'demo traders' })).total).toBe(0)
  })
  it('filters by status', () => {
    expect(refs(runQuery(shipments, dispatcher, q({ status: 'delayed' })))).toEqual(['REF-006', 'REF-014'])
  })
  it('searches reference and consignee case-insensitively', () => {
    expect(runQuery(shipments, dispatcher, q({ q: 'ref-00' })).total).toBe(9)
    expect(runQuery(shipments, dispatcher, q({ q: ' demo traders ' })).total).toBe(5)
    expect(runQuery(shipments, dispatcher, q({ q: 'zzz' })).total).toBe(0)
  })
  it('combines status, search and sort', () => {
    const r = runQuery(shipments, dispatcher, q({ status: 'delivered', q: 'goods', sort: 'eta', dir: 'desc' }))
    expect(refs(r)).toEqual(['REF-015'])
  })
  it('sorts service Economy < Standard < Express', () => {
    const r = runQuery(shipments, dispatcher, q({ sort: 'service' }))
    expect(r.rows.map((s) => s.serviceLevel).slice(0, 5)).toEqual(Array(5).fill('Economy'))
    const d = runQuery(shipments, dispatcher, q({ sort: 'service', dir: 'desc' }))
    expect(d.rows[0].serviceLevel).toBe('Express')
  })
  it('sorts by route', () => {
    const r = runQuery(shipments, dispatcher, q({ sort: 'route' }))
    expect(r.rows[0].origin).toBe('Antwerp')
  })
  it('sorts by eta desc with reference tie-break', () => {
    const all = runQuery(shipments, dispatcher, q({ sort: 'eta', dir: 'desc', page: 1 })).rows
    const etas = all.map((s) => Date.parse(s.eta!))
    expect([...etas].sort((a, b) => b - a)).toEqual(etas)
    // tie-break stays ascending by reference even when desc
    const status = runQuery(shipments, dispatcher, q({ sort: 'status', dir: 'desc' })).rows
    const tied = status.filter((s) => s.status === status[0].status).map((s) => s.reference)
    expect(tied).toEqual([...tied].sort())
  })
  it('paginates and clamps the page', () => {
    const p2 = runQuery(shipments, dispatcher, q({ page: 2 }))
    expect(p2.rows).toHaveLength(5)
    expect(p2.totalPages).toBe(2)
    expect(runQuery(shipments, dispatcher, q({ page: 99 })).page).toBe(2)
    expect(runQuery(shipments, dispatcher, q({ page: 0 })).page).toBe(1)
    expect(runQuery(shipments, dispatcher, q({ q: 'zzz', page: 5 })).totalPages).toBe(1)
  })
})

describe('parseQuery / serializeQuery', () => {
  it('drops invalid values', () => {
    const p = parseQuery(new URLSearchParams('status=bogus&sort=bogus&dir=sideways&page=abc'))
    expect(p).toEqual({ ...DEFAULT_QUERY, status: undefined })
    expect(parseQuery(new URLSearchParams('page=0')).page).toBe(1)
    expect(parseQuery(new URLSearchParams('page=-3')).page).toBe(1)
  })
  it('omits defaults and round-trips', () => {
    expect(serializeQuery(DEFAULT_QUERY).toString()).toBe('')
    const full = q({ status: 'delayed', q: 'a b', sort: 'eta', dir: 'desc', page: 2 })
    expect(parseQuery(serializeQuery(full))).toEqual(full)
  })
})
