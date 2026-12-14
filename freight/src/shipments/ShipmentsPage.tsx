import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useSession, type SessionUser } from '../auth'
import { mockShipmentRepository, type MockShipment } from '../mock'
import {
  DEFAULT_QUERY, STATUSES, parseQuery, routeOf, runQuery, serializeQuery,
  type ShipmentQuery, type SortKey,
} from './query'

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'reference', label: 'Reference' },
  { key: 'route', label: 'Route' },
  { key: 'service', label: 'Service' },
  { key: 'status', label: 'Status' },
  { key: 'eta', label: 'ETA' },
]

export function ShipmentsPage() {
  const { user } = useSession()
  const [params, setParams] = useSearchParams()
  const notice = (useLocation().state as { message?: string } | null)?.message
  const [shipments, setShipments] = useState<MockShipment[] | null>(null)

  useEffect(() => {
    let live = true
    mockShipmentRepository.list().then((list) => {
      if (live) setShipments(list)
    })
    return () => {
      live = false
    }
  }, [])

  const query = parseQuery(params)
  // Any change to status, search or sort goes back to page 1; the URL is the only state.
  const update = (patch: Partial<ShipmentQuery>, replace = false) =>
    setParams(serializeQuery({ ...query, page: 1, ...patch }), { replace })

  return (
    <section>
      <h1>Shipments</h1>
      {notice && <p role="alert">{notice}</p>}
      {!user || shipments === null ? (
        <p aria-busy="true">Loading shipments…</p>
      ) : (
        <Content shipments={shipments} user={user} query={query} update={update} />
      )}
    </section>
  )
}

interface Props {
  shipments: MockShipment[]
  user: SessionUser
  query: ShipmentQuery
  update: (patch: Partial<ShipmentQuery>, replace?: boolean) => void
}

function Content({ shipments, user, query, update }: Props) {
  const result = runQuery(shipments, user, query)
  const { page, totalPages } = result
  const reset = () => update({ ...DEFAULT_QUERY, status: undefined })

  return (
    <>
      <div className="chips" role="group" aria-label="Filter by status">
        <button type="button" className="chip" aria-pressed={!query.status} onClick={() => update({ status: undefined })}>
          All
        </button>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className="chip"
            aria-pressed={query.status === s}
            onClick={() => update({ status: query.status === s ? undefined : s })}
          >
            {s}
          </button>
        ))}
      </div>
      <label className="search">
        Search reference or consignee
        <input type="search" value={query.q} onChange={(e) => update({ q: e.target.value }, true)} />
      </label>
      <p aria-live="polite">{result.total} {result.total === 1 ? 'shipment' : 'shipments'}</p>
      {result.total === 0 ? (
        <div className="empty">
          <p>No shipments match your filters.</p>
          <button type="button" onClick={reset}>Reset filters</button>
        </div>
      ) : (
        <table className="shipments">
          <thead>
            <tr>
              {COLUMNS.map((c) => {
                const active = query.sort === c.key
                return (
                  <th key={c.key} scope="col" aria-sort={active ? (query.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                    <button
                      type="button"
                      onClick={() => update({ sort: c.key, dir: active && query.dir === 'asc' ? 'desc' : 'asc' })}
                    >
                      {c.label}
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((s) => (
              <tr key={s.id}>
                <td><Link to={`/shipments/${s.id}`}>{s.reference}</Link></td>
                <td>{routeOf(s)}</td>
                <td>{s.serviceLevel}</td>
                <td>{s.status}</td>
                <td>{s.eta ? s.eta.slice(0, 10) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <nav className="pagination" aria-label="Pagination">
        <button type="button" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>Previous</button>
        <span>Page {page} of {totalPages}</span>
        <button type="button" disabled={page >= totalPages} onClick={() => update({ page: page + 1 })}>Next</button>
      </nav>
    </>
  )
}
