import type { Package } from './types'

export function volumetricWeightKg(p: Package): number {
  return (p.lengthCm * p.widthCm * p.heightCm) / 5000
}

/** Rounds up to the next 0.5 kg; toFixed guards against float noise (e.g. 25.000000000000004). */
export function roundUpToHalfKg(x: number): number {
  return Math.ceil(Number((x * 2).toFixed(9))) / 2
}

export function chargeableWeightKg(p: Package): number {
  return roundUpToHalfKg(Math.max(p.weightKg, volumetricWeightKg(p)))
}

/** Total is the sum of per-package chargeable weights (each package rounded separately). */
export function totalChargeableWeightKg(packages: readonly Package[]): number {
  return packages.reduce((sum, p) => sum + chargeableWeightKg(p), 0)
}
