import { useEffect, useState } from 'react'
import { useSession } from '../auth'
import { mockShipmentRepository } from '../mock'
import { demoClock, demoTracking } from '../tracking'
import { StatusChart } from './StatusChart'
import { computeDashboardMetrics, type DashboardMetrics } from './metrics'

export function DashboardPage() {
  const { user } = useSession()
  const isDispatcher = user?.role === 'Dispatcher'
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)

  useEffect(() => {
    if (!isDispatcher) return
    let live = true
    setMetrics(null)
    Promise.all([mockShipmentRepository.list(), demoTracking.getAllEvents()]).then(([shipments, events]) => {
      if (live) setMetrics(computeDashboardMetrics(shipments, events, demoClock.now()))
    })
    return () => {
      live = false
    }
  }, [isDispatcher, user?.username])

  return (
    <section className="dashboard">
      <h1>Dashboard</h1>
      {metrics === null ? (
        <p aria-busy="true">Loading dashboard…</p>
      ) : (
        <>
          <ul className="kpi-tiles" aria-label="Key figures">
            <Tile label="Shipments in transit" value={String(metrics.inTransit)} />
            <Tile label="Delivered on time" value={metrics.onTimePercent === null ? '—' : `${metrics.onTimePercent}%`} />
            <Tile label="Open exceptions" value={String(metrics.openExceptions)} />
            <Tile label="Bookings today" value={String(metrics.bookingsToday)} />
          </ul>
          <section aria-labelledby="chart-heading">
            <h2 id="chart-heading">Shipments by status</h2>
            <StatusChart data={metrics.byStatus} />
          </section>
          <section aria-labelledby="exceptions-heading">
            <h2 id="exceptions-heading">Exceptions</h2>
            {metrics.exceptions.length === 0 ? (
              <p className="empty">No open exceptions.</p>
            ) : (
              <table className="shipments">
                <thead>
                  <tr><th>Reference</th><th>Type</th><th>Location</th><th>Occurred</th></tr>
                </thead>
                <tbody>
                  {metrics.exceptions.map((e) => (
                    <tr key={e.id}><td>{e.reference}</td><td>{e.type}</td><td>{e.location}</td><td>{e.occurredAt}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </section>
  )
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <li className="kpi-tile">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
    </li>
  )
}
