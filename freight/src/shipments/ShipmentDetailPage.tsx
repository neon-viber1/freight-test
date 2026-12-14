import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Clock, TrackingEvent } from '../adapters'
import type { BookingRecord } from '../domain'
import { BookingActions } from '../features/bookings/BookingActions'
import { useSession } from '../auth'
import { mockBookingRepository, mockShipmentRepository, type MockBookingRepository, type MockShipment, type MockShipmentRepository } from '../mock'
import { demoTracking, isExceptionStatus } from '../tracking'
import {
  carrierName, derivePackages, deriveParties, sortEventsNewestFirst, statusLabel, totalChargeableKg,
} from './detail'

type State =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'found'; shipment: MockShipment; events: TrackingEvent[]; booking?: BookingRecord }

const systemClock: Clock = { now: () => new Date() }

interface Props {
  clock?: Clock
  shipments?: MockShipmentRepository
  bookings?: MockBookingRepository
}

export function ShipmentDetailPage({ clock = systemClock, shipments = mockShipmentRepository, bookings = mockBookingRepository }: Props = {}) {
  const { id = '' } = useParams()
  const { user } = useSession()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const username = user?.username
  const role = user?.role

  useEffect(() => {
    if (!username) return
    let live = true
    setState({ kind: 'loading' })
    ;(async () => {
      const shipment = await shipments.getById(id)
      // Shippers only see their own shipments; others look exactly like unknown ids.
      if (!shipment || (role !== 'Dispatcher' && shipment.ownerUsername !== username)) {
        if (live) setState({ kind: 'missing' })
        return
      }
      const events = await demoTracking.getTrackingEvents(shipment.reference)
      const booking = await bookings.getByShipmentId(shipment.id)
      if (live) setState({ kind: 'found', shipment, events, booking })
    })()
    return () => {
      live = false
    }
  }, [id, username, role, shipments, bookings])

  if (state.kind === 'loading') return <p aria-busy="true">Loading shipment…</p>
  if (state.kind === 'missing') {
    return (
      <section>
        <h1>Shipment not found</h1>
        <p>No shipment matches “{id}”.</p>
        <Link to="/shipments">Back to shipments</Link>
      </section>
    )
  }

  const { shipment: s, events, booking } = state
  const parties = deriveParties(s)
  const packages = derivePackages(s)
  const timeline = sortEventsNewestFirst(events)
  const addr = (p: { address: { street: string; city: string; postalCode: string; country: string } }) =>
    `${p.address.street}, ${p.address.postalCode} ${p.address.city}, ${p.address.country}`

  return (
    <section className="shipment-detail">
      <p><Link to="/shipments">Back to shipments</Link></p>
      <h1>{s.reference}</h1>
      <p className="no-print print-actions">
        <Link to={`/shipments/${encodeURIComponent(s.id)}/label`}>Print label</Link>{' '}
        <Link to={`/shipments/${encodeURIComponent(s.id)}/bill-of-lading`}>Print bill of lading</Link>
      </p>

      <section aria-labelledby="sd-summary">
        <h2 id="sd-summary">Summary</h2>
        <dl>
          <dt>Reference</dt><dd>{s.reference}</dd>
          <dt>Status</dt><dd><span className="badge">{statusLabel(s.status)}</span></dd>
          <dt>Route</dt><dd>{s.origin} → {s.destination}</dd>
          <dt>Service level</dt><dd>{s.serviceLevel ?? '—'}</dd>
          <dt>Carrier</dt><dd>{carrierName(s)}</dd>
          <dt>ETA</dt><dd>{s.eta ? s.eta.slice(0, 10) : '—'}</dd>
          <dt>Created</dt><dd>{s.createdAt.slice(0, 10)}</dd>
        </dl>
      </section>

      {booking && (
        <BookingActions
          key={`${booking.id}:${booking.status}`}
          booking={booking}
          shipment={s}
          deps={{ shipments, bookings, clock }}
          clock={clock}
          onChanged={(b, sh) => setState({ ...state, booking: b, shipment: sh })}
        />
      )}

      <section aria-labelledby="sd-parties">
        <h2 id="sd-parties">Parties</h2>
        <dl>
          <dt>Shipper</dt><dd>{parties.shipper.name}</dd>
          <dt>Origin</dt><dd>{addr(parties.origin)}</dd>
          <dt>Consignee</dt><dd>{parties.consignee.name}</dd>
          <dt>Destination</dt><dd>{addr(parties.destination)}</dd>
        </dl>
      </section>

      <section aria-labelledby="sd-packages">
        <h2 id="sd-packages">Packages</h2>
        <table className="shipments">
          <thead>
            <tr><th scope="col">Length (cm)</th><th scope="col">Width (cm)</th><th scope="col">Height (cm)</th><th scope="col">Weight (kg)</th></tr>
          </thead>
          <tbody>
            {packages.map((p, i) => (
              <tr key={i}><td>{p.lengthCm}</td><td>{p.widthCm}</td><td>{p.heightCm}</td><td>{p.weightKg}</td></tr>
            ))}
          </tbody>
        </table>
        <p>Total chargeable weight: {totalChargeableKg(packages)} kg</p>
      </section>

      <section aria-labelledby="sd-timeline">
        <h2 id="sd-timeline">Timeline</h2>
        {timeline.length === 0 ? (
          <p>No tracking events yet.</p>
        ) : (
          <ol className="timeline">
            {timeline.map((e) => (
              <li key={e.id} className={isExceptionStatus(e.status) ? 'timeline-exception' : undefined} data-exception={isExceptionStatus(e.status) ? 'true' : undefined}>
                <span className="badge">{statusLabel(e.status)}</span>
                <span className="timeline-location">{e.location}</span>
                <time dateTime={e.occurredAt}>{e.occurredAt}</time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </section>
  )
}
