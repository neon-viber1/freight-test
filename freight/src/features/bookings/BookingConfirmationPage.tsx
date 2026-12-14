import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { BookingRecord } from '../../domain'
import { useSession } from '../../auth'
import { mockBookingRepository } from '../../mock'
import type { MockBookingRepository } from '../../mock'
import { formatMoney } from '../quotes/formatMoney'

const lineLabel = { base: 'Base', fuel: 'Fuel surcharge', remote_area: 'Remote-area surcharge' } as const
const when = (iso: string) => new Date(iso).toLocaleString()

export function BookingConfirmationPage({ bookings = mockBookingRepository }: { bookings?: MockBookingRepository }) {
  const { reference = '' } = useParams()
  const { user } = useSession()
  const username = user?.username
  const role = user?.role
  const [booking, setBooking] = useState<BookingRecord | undefined | null>(null) // null = loading
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    let live = true
    bookings.getByReference(reference).then((b) => {
      // Shippers only see their own bookings; others look exactly like unknown references.
      const visible = b && (role === 'Dispatcher' || (username !== undefined && b.ownerUsername === username))
      if (live) setBooking(visible ? b : undefined)
    })
    return () => {
      live = false
    }
  }, [bookings, reference, username, role])

  useEffect(() => {
    if (booking) heading.current?.focus()
  }, [booking])

  if (booking === null) return <p>Loading booking…</p>
  if (!booking) {
    return (
      <div className="quotes-page">
        <h1>Booking not found</h1>
        <p>
          No booking {reference} exists in this demo session. <Link to="/quotes">Back to Quotes</Link>
        </p>
      </div>
    )
  }

  return (
    <div className="quotes-page">
      <h1 ref={heading} tabIndex={-1}>
        Booking {booking.reference} confirmed
      </h1>
      <dl>
        <dt>Booking reference</dt>
        <dd>{booking.reference}</dd>
        <dt>Booking status</dt>
        <dd>{booking.status}</dd>
        <dt>Shipment</dt>
        <dd>
          <Link to={`/shipments/${booking.shipmentId}`}>{booking.shipmentId}</Link> (Booked)
        </dd>
        <dt>Shipper reference</dt>
        <dd>{booking.shipperReference}</dd>
        <dt>Lane</dt>
        <dd>
          {booking.origin} to {booking.destination} · {booking.serviceLevel}
        </dd>
        <dt>Pickup contact</dt>
        <dd>
          {booking.pickupContact.name} ({booking.pickupContact.phoneOrEmail})
        </dd>
        <dt>Pickup window</dt>
        <dd>
          {when(booking.pickupWindow.start)} – {when(booking.pickupWindow.end)}
        </dd>
      </dl>
      <h2>Price</h2>
      <dl>
        {booking.frozenPrice.lines.map((l) => (
          <div key={l.code} className="quote-line">
            <dt>{lineLabel[l.code]}</dt>
            <dd>{formatMoney(l.amount)}</dd>
          </div>
        ))}
        <div className="quote-line quote-total">
          <dt>Total</dt>
          <dd>{formatMoney(booking.frozenPrice.total)}</dd>
        </div>
      </dl>
      <p>
        <Link to="/shipments">Shipments</Link> · <Link to="/bookings">Bookings</Link>
      </p>
    </div>
  )
}
