import { STATUSES } from './types'
import type { Address, Booking, FieldError, Package, Party, Shipment, ValidationResult } from './types'

const result = (errors: FieldError[]): ValidationResult => ({ valid: errors.length === 0, errors })

const blank = (v: unknown): boolean => typeof v !== 'string' || v.trim() === ''

export function validatePackage(p: Partial<Package> | null | undefined, prefix = ''): ValidationResult {
  const errors: FieldError[] = []
  for (const key of ['lengthCm', 'widthCm', 'heightCm', 'weightKg'] as const) {
    const v: unknown = p?.[key]
    const field = `${prefix}${key}`
    if (v === undefined || v === null) errors.push({ field, message: `${key} is required` })
    else if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0)
      errors.push({ field, message: `${key} must be greater than 0` })
  }
  return result(errors)
}

/**
 * Country-agnostic rule (no country-specific format is specified):
 * 3-10 characters, alphanumeric at both ends, spaces/hyphens allowed inside.
 */
export function validatePostalCode(code: unknown): boolean {
  return typeof code === 'string' && /^[A-Za-z0-9][A-Za-z0-9 -]{1,8}[A-Za-z0-9]$/.test(code.trim())
}

export function validateAddress(a: Partial<Address> | null | undefined, prefix = ''): ValidationResult {
  const errors: FieldError[] = []
  for (const key of ['street', 'city', 'country'] as const) {
    if (blank(a?.[key])) errors.push({ field: `${prefix}${key}`, message: `${key} is required` })
  }
  if (blank(a?.postalCode)) errors.push({ field: `${prefix}postalCode`, message: 'postalCode is required' })
  else if (!validatePostalCode(a?.postalCode)) errors.push({ field: `${prefix}postalCode`, message: 'postalCode is invalid' })
  return result(errors)
}

export function validateParty(p: Partial<Party> | null | undefined, prefix = ''): ValidationResult {
  const errors: FieldError[] = []
  if (blank(p?.name)) errors.push({ field: `${prefix}name`, message: 'name is required' })
  errors.push(...validateAddress(p?.address, `${prefix}address.`).errors)
  return result(errors)
}

const norm = (s: string | undefined): string => (s ?? '').trim().toLowerCase()

export function addressesEqual(a: Address, b: Address): boolean {
  return (['street', 'city', 'postalCode', 'country'] as const).every((k) => norm(a[k]) === norm(b[k]))
}

export function validateShipment(s: Partial<Shipment> | null | undefined, prefix = ''): ValidationResult {
  const errors: FieldError[] = []
  errors.push(...validateParty(s?.origin, `${prefix}origin.`).errors)
  errors.push(...validateParty(s?.destination, `${prefix}destination.`).errors)
  const packages = s?.packages
  if (!Array.isArray(packages) || packages.length === 0) {
    errors.push({ field: `${prefix}packages`, message: 'at least one package is required' })
  } else {
    packages.forEach((p, i) => errors.push(...validatePackage(p, `${prefix}packages[${i}].`).errors))
  }
  const o = s?.origin?.address
  const d = s?.destination?.address
  if (o && d && addressesEqual(o, d)) {
    errors.push({ field: `${prefix}destination`, message: 'origin and destination must differ' })
  }
  return result(errors)
}

export function validateBooking(b: Partial<Booking> | null | undefined): ValidationResult {
  const errors: FieldError[] = []
  if (blank(b?.shipmentId)) errors.push({ field: 'shipmentId', message: 'shipmentId is required' })
  if (blank(b?.requestedPickupAt)) errors.push({ field: 'requestedPickupAt', message: 'requestedPickupAt is required' })
  if (!b?.status || !STATUSES.includes(b.status)) errors.push({ field: 'status', message: 'status is invalid' })
  errors.push(...validateShipment(b?.shipment, 'shipment.').errors)
  return result(errors)
}
