import { describe, expect, it } from 'vitest'
import { rateCard } from '../mock/rateCard'
import { quote } from './quote'
import type { QuoteInput } from './quote'
import type { Package } from './types'

const pkg = (over: Partial<Package> = {}): Package => ({ lengthCm: 10, widthCm: 10, heightCm: 10, weightKg: 10, ...over })
const input = (over: Partial<QuoteInput> = {}): QuoteInput => ({
  origin: 'Rotterdam',
  destination: 'Hamburg',
  packages: [pkg()],
  serviceLevel: 'Standard',
  ...over,
})
const ok = (i: QuoteInput) => {
  const r = quote(i, rateCard)
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code}`)
  return r.quote
}
const line = (q: ReturnType<typeof ok>, code: string) => q.lines.find((l) => l.code === code)!.amount.minor

describe('quote', () => {
  it('itemizes a Standard quote and the total equals the sum of lines', () => {
    const q = ok(input())
    expect(q.lines.map((l) => l.code)).toEqual(['base', 'fuel', 'remote_area'])
    expect(line(q, 'base')).toBe(1200) // 10 kg x 120
    expect(q.total).toEqual({ minor: q.lines.reduce((s, l) => s + l.amount.minor, 0), currency: 'EUR' })
    expect(q.total.minor).toBe(1200 + 144)
  })

  it('is deterministic and does not mutate its input', () => {
    const i = input({ packages: [pkg(), pkg({ weightKg: 3 })] })
    const copy = structuredClone(i)
    expect(quote(i, rateCard)).toEqual(quote(i, rateCard))
    expect(i).toEqual(copy)
  })

  it('orders Express > Standard > Economy for the same lane', () => {
    const t = (serviceLevel: QuoteInput['serviceLevel']) => ok(input({ serviceLevel })).total.minor
    expect(t('Express')).toBeGreaterThan(t('Standard'))
    expect(t('Standard')).toBeGreaterThan(t('Economy'))
  })

  it('adds a remote-area surcharge when either end is remote', () => {
    expect(line(ok(input({ destination: 'Piraeus', origin: 'Rotterdam' })), 'remote_area')).toBe(2500)
    expect(line(ok(input({ origin: 'Piraeus', destination: 'Rotterdam' })), 'remote_area')).toBe(2500)
  })

  it('keeps a zero remote-area line on non-remote lanes', () => {
    const q = ok(input())
    expect(q.lines).toContainEqual({ code: 'remote_area', amount: { minor: 0, currency: 'EUR' } })
  })

  it('computes fuel as 12% of base, rounded half up', () => {
    const q = ok(input({ packages: [pkg({ weightKg: 1 })], serviceLevel: 'Economy' })) // 0.5kg*... chargeable 1 kg x 84
    expect(line(q, 'base')).toBe(84)
    expect(line(q, 'fuel')).toBe(10) // 10.08
    const half = ok(input({ packages: [pkg({ weightKg: 0.5 })], serviceLevel: 'Economy' })) // base 42, fuel 5.04
    expect(line(half, 'base')).toBe(42)
    expect(line(half, 'fuel')).toBe(5)
  })

  it('bills volumetric weight when it exceeds actual weight', () => {
    // 50x40x30 = 60000 / 5000 = 12 kg vs 2 kg actual; two packages = 24 kg
    const big = pkg({ lengthCm: 50, widthCm: 40, heightCm: 30, weightKg: 2 })
    const q = ok(input({ packages: [big, big] }))
    expect(q.chargeableWeightKg).toBe(24)
    expect(line(q, 'base')).toBe(24 * 120)
  })

  it('returns UNSUPPORTED_LANE without throwing for unknown lanes and locations', () => {
    for (const i of [input({ destination: 'Lisbon' }), input({ origin: 'Nowhere' }), input({ origin: 'Lisbon', destination: 'Genoa' })]) {
      expect(() => quote(i, rateCard)).not.toThrow()
      const r = quote(i, rateCard)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error.code).toBe('UNSUPPORTED_LANE')
    }
  })

  it('rejects identical origin and destination', () => {
    const r = quote(input({ destination: 'rotterdam' }), rateCard)
    expect(r).toMatchObject({ ok: false, error: { code: 'SAME_ORIGIN_DESTINATION' } })
  })

  it('rejects empty or invalid packages without throwing', () => {
    for (const packages of [[], [pkg({ weightKg: 0 })], [pkg({ lengthCm: -1 })], undefined as unknown as Package[]]) {
      expect(() => quote(input({ packages }), rateCard)).not.toThrow()
      expect(quote(input({ packages }), rateCard)).toMatchObject({ ok: false, error: { code: 'INVALID_PACKAGES' } })
    }
  })

  it('returns a business-day ETA range, with Express no slower than Economy', () => {
    const eco = ok(input({ serviceLevel: 'Economy' })).eta
    const exp = ok(input({ serviceLevel: 'Express' })).eta
    for (const e of [eco, exp]) expect(e.minDays).toBeLessThanOrEqual(e.maxDays)
    expect(exp.maxDays).toBeLessThanOrEqual(eco.minDays)
  })
})

describe('configurable fuel surcharge percent', () => {
  const pkg = { lengthCm: 10, widthCm: 10, heightCm: 10, weightKg: 10 }
  const q = { origin: 'Rotterdam', destination: 'Hamburg', serviceLevel: 'Standard' as const, packages: [pkg] }
  const fuel = (card: typeof rateCard) => {
    const r = quote(q, card)
    if (!r.ok) throw new Error('quote failed')
    return r.quote.lines.find((l) => l.code === 'fuel')!.amount.minor
  }
  it('uses fuelSurchargePercent when set', () => {
    expect(fuel({ ...rateCard, fuelSurchargePercent: 20 })).toBe(240)
    expect(fuel({ ...rateCard, fuelSurchargePercent: 0 })).toBe(0)
  })
  it('defaults to 12% when omitted', () => {
    expect(fuel(rateCard)).toBe(144)
  })
})
