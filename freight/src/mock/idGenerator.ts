export interface IdGenerator {
  next(): string
  reset(): void
}

/** Deterministic id generator (mulberry32). The same seed yields the same sequence. */
export function createIdGenerator(seed: number, prefix = 'shp'): IdGenerator {
  let state = seed >>> 0
  const random = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return (t ^ (t >>> 14)) >>> 0
  }
  return {
    next: () => `${prefix}-${random().toString(16).padStart(8, '0')}`,
    reset: () => {
      state = seed >>> 0
    },
  }
}
