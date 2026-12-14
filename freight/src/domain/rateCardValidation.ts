export interface RateInputResult {
  valid: boolean
  /** Base rate: integer minor units. Fuel percent: the number entered. */
  value?: number
  error?: string
}

const ok = (value: number): RateInputResult => ({ valid: true, value })
const bad = (error: string): RateInputResult => ({ valid: false, error })

/** Shared text checks. Returns the parsed number or an error result. */
function parseDecimal(raw: string): { n: number } | RateInputResult {
  const t = typeof raw === 'string' ? raw.trim() : ''
  if (t === '') return bad('is required')
  if (t.startsWith('-')) return bad('must not be negative')
  if (!/^\d+(\.\d+)?$/.test(t)) return bad('must be a number')
  const decimals = t.split('.')[1]?.length ?? 0
  if (decimals > 2) return bad('at most 2 decimal places')
  return { n: Number(t) }
}

/** Validates a base rate entered in EUR per kg; value is integer minor units per kg. */
export function validateRateInput(raw: string): RateInputResult {
  const p = parseDecimal(raw)
  if (!('n' in p)) return p
  if (p.n <= 0) return bad('must be greater than 0')
  if (p.n > 10000) return bad('must be at most 10000')
  return ok(Math.round(p.n * 100))
}

/** Validates a fuel surcharge percent (0-100 inclusive). */
export function validateFuelPercent(raw: string): RateInputResult {
  const p = parseDecimal(raw)
  if (!('n' in p)) return p
  if (p.n > 100) return bad('must be at most 100')
  return ok(p.n)
}
