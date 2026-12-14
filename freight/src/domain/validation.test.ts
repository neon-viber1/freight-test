import { describe, expect, it } from 'vitest'
import {
  addressesEqual, validateAddress, validateBooking, validatePackage, validatePostalCode, validateShipment,
} from './validation'
import type { Address, Booking, Package, Party, Shipment } from './types'

const pkg: Package = { lengthCm: 10, widthCm: 10, heightCm: 10, weightKg: 2 }
const addr = (o: Partial<Address> = {}): Address => ({ street: '1 Main St', city: 'Hamburg', postalCode: '20457', country: 'DE', ...o })
const party = (a: Address, name = 'Acme'): Party => ({ name, address: a })
const shipment = (o: Partial<Shipment> = {}): Shipment => ({
  id: 's1', reference: 'R1', origin: party(addr()), destination: party(addr({ street: '2 Quay', city: 'Rotterdam', postalCode: '1011 AB', country: 'NL' })),
  packages: [pkg], status: 'draft', createdAt: '2026-01-01T00:00:00Z', ...o,
})

describe('validatePackage', () => {
  it('accepts a valid package', () => expect(validatePackage(pkg)).toEqual({ valid: true, errors: [] }))
  it('reports missing fields', () => {
    expect(validatePackage({ widthCm: 1, heightCm: 1, weightKg: 1 }).errors).toEqual([{ field: 'lengthCm', message: 'lengthCm is required' }])
  })
  it.each([0, -1, NaN, Infinity, '5' as unknown as number])('rejects %s', (v) => {
    expect(validatePackage({ ...pkg, lengthCm: v }).errors).toEqual([{ field: 'lengthCm', message: 'lengthCm must be greater than 0' }])
  })
  it('flags weight and uses prefix', () => {
    expect(validatePackage({ ...pkg, weightKg: 0 }, 'p.').errors).toEqual([{ field: 'p.weightKg', message: 'weightKg must be greater than 0' }])
  })
})

describe('postal codes', () => {
  it.each(['', '   ', 'A', 'AB', '12345678901', '12$45'])('invalid %j', (c) => expect(validatePostalCode(c)).toBe(false))
  it.each(['1011 AB', 'SW1A-1AA', '20457'])('valid %j', (c) => expect(validatePostalCode(c)).toBe(true))
  it('address errors', () => {
    expect(validateAddress(addr({ postalCode: '12$45' }), 'a.').errors).toEqual([{ field: 'a.postalCode', message: 'postalCode is invalid' }])
    expect(validateAddress(addr({ postalCode: '' })).errors).toEqual([{ field: 'postalCode', message: 'postalCode is required' }])
  })
})

describe('validateShipment', () => {
  it('accepts a valid shipment', () => expect(validateShipment(shipment())).toEqual({ valid: true, errors: [] }))
  it('reports indexed package errors', () => {
    const r = validateShipment(shipment({ packages: [pkg, { ...pkg, weightKg: -1 }] }))
    expect(r.errors).toEqual([{ field: 'packages[1].weightKg', message: 'weightKg must be greater than 0' }])
  })
  it('requires packages', () => {
    expect(validateShipment(shipment({ packages: [] })).errors).toEqual([{ field: 'packages', message: 'at least one package is required' }])
  })
  it('reports postal codes under party addresses', () => {
    const s = shipment({ origin: party(addr({ postalCode: 'A' })) })
    expect(validateShipment(s).errors).toEqual([{ field: 'origin.address.postalCode', message: 'postalCode is invalid' }])
    const d = shipment({ destination: party(addr({ postalCode: 'A', city: 'X' })) })
    expect(validateShipment(d).errors[0].field).toBe('destination.address.postalCode')
  })
  it('flags identical origin/destination, ignoring case and whitespace', () => {
    const err = [{ field: 'destination', message: 'origin and destination must differ' }]
    expect(validateShipment(shipment({ destination: party(addr()) })).errors).toEqual(err)
    const same = addr({ street: '  1 MAIN st ', city: 'HAMBURG ' })
    expect(validateShipment(shipment({ destination: party(same) })).errors).toEqual(err)
  })
  it('does not flag when only postal code differs', () => {
    expect(validateShipment(shipment({ destination: party(addr({ postalCode: '20458' })) })).valid).toBe(true)
    expect(addressesEqual(addr(), addr({ postalCode: '20458' }))).toBe(false)
  })
  it('handles missing input without throwing', () => {
    expect(validateShipment(undefined).valid).toBe(false)
  })
  it('does not mutate frozen input and is repeatable', () => {
    const s = Object.freeze(shipment({ packages: [{ ...pkg, lengthCm: 0 }] }))
    expect(validateShipment(s)).toEqual(validateShipment(s))
  })
})

describe('validateBooking', () => {
  const booking = (o: Partial<Booking> = {}): Booking => ({ id: 'b1', shipmentId: 's1', shipment: shipment(), requestedPickupAt: '2026-02-01T00:00:00Z', status: 'booked', ...o })
  it('accepts a valid booking', () => expect(validateBooking(booking())).toEqual({ valid: true, errors: [] }))
  it('reports required, status and nested errors', () => {
    const r = validateBooking(booking({ shipmentId: '', status: 'bogus' as never, shipment: shipment({ packages: [] }) }))
    expect(r.errors).toEqual([
      { field: 'shipmentId', message: 'shipmentId is required' },
      { field: 'status', message: 'status is invalid' },
      { field: 'shipment.packages', message: 'at least one package is required' },
    ])
  })
})
