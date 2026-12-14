import { describe, expect, it } from 'vitest'
import { chargeableWeightKg, roundUpToHalfKg, totalChargeableWeightKg, volumetricWeightKg } from './chargeableWeight'
import type { Package } from './types'

const pkg = (l: number, w: number, h: number, kg: number): Package => ({ lengthCm: l, widthCm: w, heightCm: h, weightKg: kg })

describe('chargeable weight', () => {
  it('volumetric = L*W*H/5000', () => expect(volumetricWeightKg(pkg(50, 50, 50, 1))).toBe(25))
  it('uses volumetric when larger (25 stays 25)', () => expect(chargeableWeightKg(pkg(50, 50, 50, 3))).toBe(25))
  it('uses actual when larger', () => expect(chargeableWeightKg(pkg(10, 10, 10, 10))).toBe(10))
  it('25.1 rounds to 25.5', () => expect(chargeableWeightKg(pkg(1, 1, 1, 25.1))).toBe(25.5))
  it('0.5 stays 0.5', () => expect(chargeableWeightKg(pkg(1, 1, 1, 0.5))).toBe(0.5))
  it('0.51 rounds to 1', () => expect(chargeableWeightKg(pkg(1, 1, 1, 0.51))).toBe(1))
  it('1.0 stays 1', () => expect(chargeableWeightKg(pkg(1, 1, 1, 1))).toBe(1))
  it('1.01 rounds to 1.5', () => expect(chargeableWeightKg(pkg(1, 1, 1, 1.01))).toBe(1.5))
  it('0.1 rounds to 0.5', () => expect(chargeableWeightKg(pkg(1, 1, 1, 0.1))).toBe(0.5))
  it('equal actual and volumetric', () => expect(chargeableWeightKg(pkg(50, 50, 50, 25))).toBe(25))
  it('ignores float noise', () => {
    expect(roundUpToHalfKg(25.000000000000004)).toBe(25)
    expect(chargeableWeightKg(pkg(10, 10, 10, 0.2))).toBe(0.5)
  })
  it('roundUpToHalfKg', () => {
    expect(roundUpToHalfKg(2.5)).toBe(2.5)
    expect(roundUpToHalfKg(2.5000001)).toBe(3)
  })
  it('totals per-package chargeable weights', () => {
    expect(totalChargeableWeightKg([pkg(1, 1, 1, 0.1), pkg(1, 1, 1, 1.01)])).toBe(2)
    expect(totalChargeableWeightKg([])).toBe(0)
  })
  it('is pure', () => {
    const p = Object.freeze(pkg(50, 50, 50, 3))
    expect(chargeableWeightKg(p)).toBe(chargeableWeightKg(p))
    expect(p).toEqual(pkg(50, 50, 50, 3))
  })
})
