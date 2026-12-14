import { totalChargeableKg, carrierName, derivePackages, deriveParties } from '../../shipments/detail'
import type { MockShipment } from '../../mock'
import { Barcode } from './Barcode'
import { PartyBlock, PrintGate } from './PrintShell'
import { SyntheticWatermark } from './SyntheticWatermark'
import { usePrintableShipment } from './usePrintableShipment'

export function ShippingLabel({ shipment: s }: { shipment: MockShipment }) {
  const parties = deriveParties(s)
  const packages = derivePackages(s)
  const totalKg = packages.reduce((n, p) => n + p.weightKg, 0)
  return (
    <article className="print-page print-label" aria-label="Shipping label">
      <SyntheticWatermark />
      <h1 className="label-tracking">{s.reference}</h1>
      <Barcode value={s.reference} />
      <div className="label-parties">
        <PartyBlock title="Ship from" party={parties.shipper} />
        <PartyBlock title="Ship to" party={parties.consignee} />
      </div>
      <table className="print-table">
        <thead>
          <tr><th scope="col">#</th><th scope="col">L×W×H (cm)</th><th scope="col">Weight (kg)</th></tr>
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
      <p>Chargeable weight: {totalChargeableKg(packages)} kg</p>
      <p>Carrier: {carrierName(s)}{s.serviceLevel ? ` · ${s.serviceLevel}` : ''}</p>
    </article>
  )
}

export function ShippingLabelPage() {
  const state = usePrintableShipment()
  return <PrintGate state={state}>{state.kind === 'found' && <ShippingLabel shipment={state.shipment} />}</PrintGate>
}
