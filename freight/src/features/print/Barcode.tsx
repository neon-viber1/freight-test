const START = [2, 1, 1, 2]
const STOP = [2, 3, 1, 1, 2]

/**
 * Deterministic, explicitly synthetic bar widths (1-4 modules). Not Code 128 or any scannable standard.
 * Alternating entries are bar, space, bar, space...
 */
export function encodeSyntheticBars(value: string): number[] {
  if (value.length === 0) throw new Error('Barcode value must not be empty')
  const widths = [...START]
  for (const ch of value) {
    const c = ch.codePointAt(0)!
    widths.push((c % 4) + 1, (Math.floor(c / 4) % 4) + 1, (Math.floor(c / 16) % 4) + 1, (Math.floor(c / 64) % 3) + 1)
  }
  widths.push(...STOP)
  return widths
}

export function Barcode({ value, height = 48 }: { value: string; height?: number }) {
  const widths = encodeSyntheticBars(value)
  const total = widths.reduce((a, b) => a + b, 0)
  const bars: { x: number; w: number }[] = []
  let x = 0
  widths.forEach((w, i) => {
    if (i % 2 === 0) bars.push({ x, w })
    x += w
  })
  return (
    <svg
      className="synthetic-barcode"
      role="img"
      aria-label={`Synthetic barcode for ${value}`}
      viewBox={`0 0 ${total} ${height}`}
      preserveAspectRatio="none"
      width="100%"
      height={height}
    >
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y={0} width={b.w} height={height} fill="#000" />
      ))}
    </svg>
  )
}
