import { totalChargeableKg, carrierName, derivePackages, deriveParties } from '../../shipments/detail'
import type { MockShipment } from '../../mock'
import { Barcode } from './Barcode'
import { PartyBlock, PrintGate } from './PrintShell'
import { SyntheticWatermark } from './SyntheticWatermark'
import { usePrintableShipment } from './usePrintableShipment'

export function BillOfLading({ shipment: s }: { shipment: MockShipment }) {
  const parties = deriveParties(s)
  const packages = derivePackages(s)
  const totalKg = packages.reduce((n, p) => n + p.weightKg, 0)
  return (
    <article className="print-page print-bol" aria-label="Bill of lading">
      <SyntheticWatermark />
      <header className="bol-header">
        <div>
          <h1>Bill of Lading</h1>
          <p>Reference: <strong>{s.reference}</strong></p>
          <p>Date: {s.createdAt.slice(0, 10)}</p>
        </div>
        <div className="bol-barcode"><Barcode value={s.reference} /></div>
      </header>
      <div className="bol-parties">
        <PartyBlock title="Shipper" party={parties.shipper} />
        <PartyBlock title="Consignee" party={parties.consignee} />
      </div>
      <dl className="bol-route">
        <dt>Origin</dt><dd>{s.origin}</dd>
        <dt>Destination</dt><dd>{s.destination}</dd>
        <dt>Carrier</dt><dd>{carrierName(s)}</dd>
        {s.serviceLevel && (<><dt>Service level</dt><dd>{s.serviceLevel}</dd></>)}
      </dl>
      <table className="print-table">
        <thead>
          <tr><th scope="col">#</th><th scope="col">Dimensions (cm)</th><th scope="col">Weight (kg)</th></tr>
        </thead>
        <tbody>
          {packages.map((p, i) => (
            <tr key={i}><td>{i + 1}</td><td>{p.lengthCm} × {p.widthCm} × {p.heightCm}</td><td>{p.weightKg}</td></tr>
          ))}
        </tbody>
        <tfoot>
          <tr><th scope="row" colSpan={2}>Total ({packages.length} {packages.length === 1 ? 'package' : 'packages'})</th><td>{totalKg}</td></tr>
        </tfoot>
      </table>
      <p>Total chargeable weight: {totalChargeableKg(packages)} kg</p>
      <div className="bol-signature">
        <span>Signature: ______________________</span>
        <span>Date: ______________</span>
      </div>
    </article>
  )
}

export function BillOfLadingPage() {
  const state = usePrintableShipment()
  return <PrintGate state={state}>{state.kind === 'found' && <BillOfLading shipment={state.shipment} />}</PrintGate>
}
