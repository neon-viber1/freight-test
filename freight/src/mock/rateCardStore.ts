import type { RateCard } from '../domain/quote'
import { FUEL_SURCHARGE_RATE_PERCENT } from '../domain/quote'
import { rateCard } from './rateCard'
import type { ServiceLevel } from './types'

export interface RateCardStore {
  /** Returns a deep copy of the current rate card. Read at call time; do not cache. */
  get(): RateCard
  setLaneRate(laneIndex: number, serviceLevel: ServiceLevel, perKgMinor: number): void
  setFuelPercent(percent: number): void
  reset(): void
  subscribe(listener: () => void): () => void
}

export function createRateCardStore(seed: RateCard = rateCard): RateCardStore {
  const initial = (): RateCard => ({
    ...structuredClone(seed),
    fuelSurchargePercent: seed.fuelSurchargePercent ?? FUEL_SURCHARGE_RATE_PERCENT,
  })
  let state = initial()
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())

  return {
    get: () => structuredClone(state),
    setLaneRate(laneIndex, serviceLevel, perKgMinor) {
      const lane = state.lanes[laneIndex]
      if (!lane?.rates[serviceLevel]) throw new Error(`unknown lane or service level: ${laneIndex} ${serviceLevel}`)
      state = {
        ...state,
        lanes: state.lanes.map((l, i) =>
          i === laneIndex ? { ...l, rates: { ...l.rates, [serviceLevel]: { ...l.rates[serviceLevel], perKgMinor } } } : l,
        ),
      }
      emit()
    },
    setFuelPercent(percent) {
      state = { ...state, fuelSurchargePercent: percent }
      emit()
    },
    reset() {
      state = initial()
      emit()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

/** Shared demo rate card store; quotes should read `rateCardStore.get()`. */
export const rateCardStore = createRateCardStore()
