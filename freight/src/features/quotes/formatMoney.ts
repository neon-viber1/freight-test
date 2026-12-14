import type { Money } from '../../adapters'

/** Formats integer minor units, e.g. { minor: 12345, currency: 'EUR' } -> "EUR 123.45". */
export function formatMoney(m: Money): string {
  const sign = m.minor < 0 ? '-' : ''
  const abs = Math.abs(m.minor)
  const major = Math.floor(abs / 100)
  const cents = String(abs % 100).padStart(2, '0')
  return `${sign}${m.currency} ${major}.${cents}`
}
