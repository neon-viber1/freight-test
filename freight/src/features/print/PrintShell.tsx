import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { Party } from '../../domain'
import type { PrintableState } from './usePrintableShipment'
import './print.css'

/** Renders loading / not-found states, or the document for a found shipment. */
export function PrintGate({ state, children }: { state: PrintableState; children: ReactNode }) {
  if (state.kind === 'loading') return <p aria-busy="true">Loading shipment…</p>
  if (state.kind === 'missing') {
    return (
      <section>
        <h1>Shipment not found</h1>
        <p>No shipment matches “{state.id}”.</p>
        <Link to="/shipments">Back to shipments</Link>
      </section>
    )
  }
  return (
    <>
      <div className="print-toolbar no-print">
        <button type="button" onClick={() => window.print()}>Print</button>
        <Link to={`/shipments/${encodeURIComponent(state.shipment.id)}`}>Back to shipment</Link>
      </div>
      {children}
    </>
  )
}

export function PartyBlock({ title, party }: { title: string; party: Party }) {
  const { address: a } = party
  const cityLine = [a.postalCode, a.city].filter(Boolean).join(' ')
  return (
    <section className="party-block" aria-label={title}>
      <h2>{title}</h2>
      <p className="party-name">{party.name}</p>
      {a.street && <p>{a.street}</p>}
      {cityLine && <p>{cityLine}</p>}
      {a.country && <p>{a.country}</p>}
    </section>
  )
}
