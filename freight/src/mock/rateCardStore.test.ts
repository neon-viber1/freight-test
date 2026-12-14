import { quote } from '../domain/quote'
import type { QuoteInput } from '../domain/quote'
import { rateCard } from './rateCard'
import { resetDemoData } from './index'
import { createRateCardStore, rateCardStore } from './rateCardStore'

const input: QuoteInput = {
  origin: 'Rotterdam',
  destination: 'Hamburg',
  serviceLevel: 'Standard',
  packages: [{ lengthCm: 10, widthCm: 10, heightCm: 10, weightKg: 10 }],
}
const total = (store = rateCardStore) => {
  const r = quote(input, store.get())
  if (!r.ok) throw new Error('quote failed')
  return r.quote
}

afterEach(() => rateCardStore.reset())

describe('rateCardStore', () => {
  it('starts at the seed with 12% fuel and does not mutate the seed', () => {
    const s = createRateCardStore()
    expect(s.get().fuelSurchargePercent).toBe(12)
    s.setLaneRate(0, 'Standard', 5000)
    expect(rateCard.lanes[0].rates.Standard.perKgMinor).toBe(120)
    expect(rateCard.fuelSurchargePercent).toBeUndefined()
  })

  it('get() returns a copy', () => {
    const copy = rateCardStore.get() as unknown as { lanes: { rates: { Standard: { perKgMinor: number } } }[] }
    copy.lanes[0].rates.Standard.perKgMinor = 99999
    expect(rateCardStore.get().lanes[0].rates.Standard.perKgMinor).toBe(120)
  })

  it('edits change subsequent quotes and reset restores them', () => {
    expect(total().total.minor).toBe(1344)
    rateCardStore.setLaneRate(0, 'Standard', 200)
    expect(total().total.minor).toBe(2240)
    rateCardStore.reset()
    rateCardStore.setFuelPercent(20)
    const q = total()
    expect(q.lines.find((l) => l.code === 'fuel')?.amount.minor).toBe(240)
    expect(q.total.minor).toBe(1440)
    rateCardStore.reset()
    expect(total().total.minor).toBe(1344)
  })

  it('notifies subscribers until unsubscribed', () => {
    const fn = vi.fn()
    const off = rateCardStore.subscribe(fn)
    rateCardStore.setFuelPercent(5)
    rateCardStore.setLaneRate(0, 'Economy', 10)
    rateCardStore.reset()
    expect(fn).toHaveBeenCalledTimes(3)
    off()
    rateCardStore.setFuelPercent(6)
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('resetDemoData() resets the shared rate card', () => {
    rateCardStore.setLaneRate(0, 'Standard', 200)
    rateCardStore.setFuelPercent(30)
    resetDemoData()
    expect(total().total.minor).toBe(1344)
    expect(rateCardStore.get().fuelSurchargePercent).toBe(12)
  })
})
