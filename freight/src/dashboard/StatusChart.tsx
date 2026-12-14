interface Props {
  data: { status: string; count: number }[]
}

const W = 560
const H = 220
const PAD = { top: 20, bottom: 40, left: 8, right: 8 }

export function StatusChart({ data }: Props) {
  const max = Math.max(1, ...data.map((d) => d.count))
  const total = data.reduce((sum, d) => sum + d.count, 0)
  const slot = (W - PAD.left - PAD.right) / Math.max(1, data.length)
  const plotH = H - PAD.top - PAD.bottom
  return (
    <div className="status-chart">
      <svg role="img" aria-labelledby="chart-title chart-desc" viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }}>
        <title id="chart-title">Shipments by status</title>
        <desc id="chart-desc">{`Bar chart of ${total} shipments across ${data.length} statuses. The same numbers are in the table below.`}</desc>
        {data.map((d, i) => {
          const h = (d.count / max) * plotH
          const x = PAD.left + i * slot + slot * 0.15
          const w = slot * 0.7
          return (
            <g key={d.status}>
              <rect
                x={x} y={PAD.top + plotH - h} width={w} height={h} fill="#0b2545"
                aria-label={`${d.status}: ${d.count} ${d.count === 1 ? 'shipment' : 'shipments'}`}
              />
              <text x={x + w / 2} y={PAD.top + plotH - h - 4} textAnchor="middle" fontSize="12" aria-hidden="true">{d.count}</text>
              <text x={x + w / 2} y={H - 20} textAnchor="middle" fontSize="11" aria-hidden="true">{d.status}</text>
            </g>
          )
        })}
      </svg>
      <table className="shipments">
        <caption>Shipments by status</caption>
        <thead>
          <tr><th scope="col">Status</th><th scope="col">Shipments</th></tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.status}><td>{d.status}</td><td>{d.count}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
