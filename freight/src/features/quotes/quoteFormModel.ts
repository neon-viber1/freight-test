import { totalChargeableWeightKg, validatePackage } from '../../domain'
import type { FieldError, Package } from '../../domain'

export interface PackageRowState {
  lengthCm: string
  widthCm: string
  heightCm: string
  weightKg: string
}

export interface QuoteFormState {
  origin: string
  destination: string
  readyDate: string // yyyy-mm-dd
  packages: PackageRowState[]
}

export const PACKAGE_FIELDS = ['lengthCm', 'widthCm', 'heightCm', 'weightKg'] as const

export const emptyRow = (): PackageRowState => ({ lengthCm: '', widthCm: '', heightCm: '', weightKg: '' })

export const initialFormState = (): QuoteFormState => ({
  origin: '',
  destination: '',
  readyDate: '',
  packages: [emptyRow()],
})

/** Blank or non-numeric text is undefined / NaN so the domain validation reports it. */
function parseNumber(text: string): number | undefined {
  if (text.trim() === '') return undefined
  return Number(text)
}

export function parseRow(row: PackageRowState): Partial<Package> {
  return {
    lengthCm: parseNumber(row.lengthCm),
    widthCm: parseNumber(row.widthCm),
    heightCm: parseNumber(row.heightCm),
    weightKg: parseNumber(row.weightKg),
  }
}

const isComplete = (p: Partial<Package>): p is Package => validatePackage(p).valid

export interface Totals {
  packageCount: number
  actualWeightKg: number
  chargeableWeightKg: number
}

/** Live totals. Rows that are blank or invalid are ignored, so the result is never NaN. */
export function computeTotals(rows: readonly PackageRowState[]): Totals {
  const complete = rows.map(parseRow).filter(isComplete)
  return {
    packageCount: complete.length,
    actualWeightKg: complete.reduce((sum, p) => sum + p.weightKg, 0),
    chargeableWeightKg: totalChargeableWeightKg(complete),
  }
}

/** Local date (yyyy-mm-dd) of the given instant. */
export function toDateInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Field keys: origin, destination, readyDate, packages[i].lengthCm, ... */
export type FormErrors = Record<string, string>

export interface ParsedForm {
  errors: FormErrors
  packages: Package[]
}

export function validateForm(form: QuoteFormState, today: Date): ParsedForm {
  const errors: FormErrors = {}
  if (form.origin === '') errors.origin = 'Select an origin'
  if (form.destination === '') errors.destination = 'Select a destination'
  else if (form.origin === form.destination) errors.destination = 'Origin and destination must differ'

  // Ready date is not covered by the domain validation; minimal local check.
  if (form.readyDate === '') errors.readyDate = 'Ready date is required'
  else if (form.readyDate < toDateInput(today)) errors.readyDate = 'Ready date cannot be in the past'

  const packages: Package[] = []
  form.packages.forEach((row, i) => {
    const parsed = parseRow(row)
    const result = validatePackage(parsed, `packages[${i}].`)
    result.errors.forEach((e: FieldError) => {
      errors[e.field] = e.message
    })
    if (result.valid) packages.push(parsed as Package)
  })
  return { errors, packages }
}

/** Key of the first invalid field in form order, for focusing. */
export function firstErrorKey(errors: FormErrors, rowCount: number): string | undefined {
  const order = ['origin', 'destination', 'readyDate']
  for (let i = 0; i < rowCount; i++) for (const f of PACKAGE_FIELDS) order.push(`packages[${i}].${f}`)
  return order.find((k) => k in errors)
}

/** DOM id for a field key. */
export const fieldId = (key: string): string => `quote-${key.replace(/[[\].]+/g, '-').replace(/-$/, '')}`
