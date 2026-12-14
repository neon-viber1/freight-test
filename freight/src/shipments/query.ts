import type { SessionUser } from '../auth'
import type { MockShipment } from '../mock'

export const STATUSES = ['created', 'booked', 'in_transit', 'at_customs', 'delayed', 'delivered', 'cancelled'] as const
export const SORT_KEYS = ['reference', 'route', 'service', 'status', 'eta'] as const
export type SortKey = (typeof SORT_KEYS)[number]
export type SortDir = 'asc' | 'desc'

export interface ShipmentQuery {
  status?: string
  q: string
  sort: SortKey
  dir: SortDir
  page: number
}

export const PAGE_SIZE = 10
export const DEFAULT_QUERY: ShipmentQuery = { q: '', sort: 'reference', dir: 'asc', page: 1 }

const SERVICE_ORDER: Record<string, number> = { Economy: 0, Standard: 1, Express: 2 }

export function parseQuery(params: URLSearchParams): ShipmentQuery {
  const status = params.get('status')
  const sort = params.get('sort')
  const dir = params.get('dir')
  const pageRaw = params.get('page')
  const page = pageRaw !== null && /^\d+$/.test(pageRaw) ? Number(pageRaw) : 0
  return {
    status: status && (STATUSES as readonly string[]).includes(status) ? status : undefined,
    q: params.get('q') ?? '',
    sort: sort && (SORT_KEYS as readonly string[]).includes(sort) ? (sort as SortKey) : DEFAULT_QUERY.sort,
    dir: dir === 'asc' || dir === 'desc' ? dir : DEFAULT_QUERY.dir,
    page: page >= 1 ? page : 1,
  }
}

export function serializeQuery(query: ShipmentQuery): URLSearchParams {
  const p = new URLSearchParams()
  if (query.status) p.set('status', query.status)
  if (query.q) p.set('q', query.q)
  if (query.sort !== DEFAULT_QUERY.sort) p.set('sort', query.sort)
  if (query.dir !== DEFAULT_QUERY.dir) p.set('dir', query.dir)
  if (query.page !== DEFAULT_QUERY.page) p.set('page', String(query.page))
  return p
}

export function routeOf(s: MockShipment): string {
  return `${s.origin} → ${s.destination}`
}

function sortValue(s: MockShipment, key: SortKey): string | number {
  switch (key) {
    case 'route': return routeOf(s)
    case 'service': return SERVICE_ORDER[s.serviceLevel ?? ''] ?? -1
    case 'status': return s.status
    case 'eta': return s.eta ? Date.parse(s.eta) : 0
    default: return s.reference
  }
}

function compare(a: string | number, b: string | number): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export interface QueryResult {
  rows: MockShipment[]
  total: number
  page: number
  totalPages: number
}

export function runQuery(shipments: readonly MockShipment[], user: SessionUser, query: ShipmentQuery): QueryResult {
  const needle = query.q.trim().toLowerCase()
  const sign = query.dir === 'desc' ? -1 : 1
  const filtered = shipments
    .filter((s) => user.role === 'Dispatcher' || s.ownerUsername === user.username)
    .filter((s) => !query.status || s.status === query.status)
    .filter((s) => !needle || s.reference.toLowerCase().includes(needle) || (s.consignee ?? '').toLowerCase().includes(needle))
    .sort(
      (a, b) =>
        sign * compare(sortValue(a, query.sort), sortValue(b, query.sort)) || compare(a.reference, b.reference),
    )
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(Math.max(1, query.page), totalPages)
  return { rows: filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total, page, totalPages }
}
