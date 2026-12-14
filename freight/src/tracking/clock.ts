import type { Clock } from '../adapters'

export interface AdvanceableClock extends Clock {
  advance(hours: number): void
  reset(): void
}

export const DEMO_START = '2026-01-01T00:00:00.000Z'

/** A clock that only moves when advance() is called. Never reads the real time. */
export function createSimulatedClock(start: string = DEMO_START): AdvanceableClock {
  let current = new Date(start).getTime()
  return {
    now: () => new Date(current),
    advance(hours) {
      current += hours * 3_600_000
    },
    reset() {
      current = new Date(start).getTime()
    },
  }
}
