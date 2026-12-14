import type { Money } from '../adapters/types'
import type { ServiceLevel } from '../mock/types'
import { totalChargeableWeightKg } from './chargeableWeight'
import type { Package } from './types'
import { validatePackage } from './validation'

/** Default fuel surcharge applied to the base line: 12% of base. Used when the rate card sets no `fuelSurchargePercent`. */
export const FUEL_SURCHARGE_RATE_PERCENT = 12

export interface ServiceRate {
  /** Base rate per chargeable kg, in integer minor units. */
  perKgMinor: number
  /** Transit time in business days. */
  etaMinDays: number
  etaMaxDays: number
}

export interface RateCardLane {
  /** Location names. Lanes are symmetric: a lane applies in both directions. */
  origin: string
  destination: string
  rates: Readonly<Record<ServiceLevel, ServiceRate>>
}

export interface RateCard {
  currency: Money['currency']
  lanes: readonly RateCardLane[]
  /** Location names treated as remote areas. */
  remoteLocations: readonly string[]
  /** Flat remote-area surcharge in minor units (applied once if either end is remote). */
  remoteSurchargeMinor: number
  /** Fuel surcharge percent of base (0-100). Defaults to FUEL_SURCHARGE_RATE_PERCENT when omitted. */
  fuelSurchargePercent?: number
}

export interface QuoteInput {
  origin: string
  destination: string
  packages: readonly Package[]
  serviceLevel: ServiceLevel
}

export type QuoteLineCode = 'base' | 'fuel' | 'remote_area'

export interface QuoteLine {
  code: QuoteLineCode
  amount: Money
}

export interface RateQuote {
  lines: QuoteLine[]
  total: Money
  chargeableWeightKg: number
  eta: { minDays: number; maxDays: number } // business days
}

export type QuoteErrorCode = 'UNSUPPORTED_LANE' | 'SAME_ORIGIN_DESTINATION' | 'INVALID_PACKAGES'

export interface QuoteError {
  code: QuoteErrorCode
  message: string
}

export type QuoteResult = { ok: true; quote: RateQuote } | { ok: false; error: QuoteError }

const fail = (code: QuoteErrorCode, message: string): QuoteResult => ({ ok: false, error: { code, message } })

const norm = (s: unknown): string => (typeof s === 'string' ? s.trim().toLowerCase() : '')

/**
 * Pure quote: no clock, randomness or shared state, and inputs are not mutated.
 * Returns a typed error instead of throwing for unsupported or invalid input.
 * Rounding: each money line is an integer; base = perKg x chargeable kg rounded
 * half up, fuel = the card's fuel percent (default 12%) of base rounded half up (integer arithmetic).
 */
export function quote(input: QuoteInput, rateCard: RateCard): QuoteResult {
  const packages = input?.packages
  if (!Array.isArray(packages) || packages.length === 0) {
    return fail('INVALID_PACKAGES', 'at least one package is required')
  }
  for (const p of packages) {
    if (!validatePackage(p).valid) return fail('INVALID_PACKAGES', 'package dimensions and weight must be greater than 0')
  }

  const origin = norm(input.origin)
  const destination = norm(input.destination)
  if (origin !== '' && origin === destination) {
    return fail('SAME_ORIGIN_DESTINATION', 'origin and destination must differ')
  }

  const lane = rateCard.lanes.find((l) => {
    const a = norm(l.origin)
    const b = norm(l.destination)
    return (a === origin && b === destination) || (a === destination && b === origin)
  })
  const rate = lane?.rates[input.serviceLevel]
  if (!lane || !rate) {
    return fail('UNSUPPORTED_LANE', `no rate for ${String(input.origin)} to ${String(input.destination)} (${String(input.serviceLevel)})`)
  }

  const chargeableWeightKg = totalChargeableWeightKg(packages)
  const base = Math.round(rate.perKgMinor * chargeableWeightKg)
  const fuel = Math.floor((base * (rateCard.fuelSurchargePercent ?? FUEL_SURCHARGE_RATE_PERCENT) + 50) / 100)
  const remoteSet = new Set(rateCard.remoteLocations.map(norm))
  const remote = remoteSet.has(origin) || remoteSet.has(destination) ? rateCard.remoteSurchargeMinor : 0

  const money = (minor: number): Money => ({ minor, currency: rateCard.currency })
  return {
    ok: true,
    quote: {
      lines: [
        { code: 'base', amount: money(base) },
        { code: 'fuel', amount: money(fuel) },
        { code: 'remote_area', amount: money(remote) },
      ],
      total: money(base + fuel + remote),
      chargeableWeightKg,
      eta: { minDays: rate.etaMinDays, maxDays: rate.etaMaxDays },
    },
  }
}
