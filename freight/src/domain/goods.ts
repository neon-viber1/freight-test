import type { FieldError, ValidationResult } from './types'

export const GOODS_CATEGORIES = ['General', 'Electronics', 'Dangerous goods', 'Perishables'] as const
export type GoodsCategory = (typeof GOODS_CATEGORIES)[number]

/** Declared contents stored on a booking. */
export interface GoodsDeclaration {
  category: GoodsCategory
  /** Harmonized System code: 6 to 10 digits, digits only. */
  hsCode: string
  /** Positive amount in major units of `currency`. */
  declaredValue: number
  /** Three uppercase letters, e.g. EUR. */
  currency: string
  /** Required for Dangerous goods. Only presence is checked; no UN number format is enforced. Not kept for other categories. */
  unNumber?: string
}

/** Raw declaration as entered, before validation. */
export interface GoodsDeclarationInput {
  category: string
  hsCode: string
  declaredValue: number
  currency: string
  unNumber?: string
}

export const GOODS_MESSAGES = {
  category: `Goods category must be one of: ${GOODS_CATEGORIES.join(', ')}.`,
  hsCode: 'HS code must be 6 to 10 digits.',
  declaredValue: 'Declared value must be greater than 0.',
  currency: 'Currency must be a 3-letter ISO code, for example EUR.',
  unNumber: 'Dangerous goods require a UN number.',
  dangerousEconomy: 'Dangerous goods cannot be shipped with Economy service.',
  perishablesExpress: 'Perishables require Express service.',
} as const

const HS_CODE = /^\d{6,10}$/
const CURRENCY = /^[A-Z]{3}$/

/**
 * Pure check of a goods declaration against the booking's service level.
 * Fields: goodsCategory, hsCode, declaredValue, currency, unNumber. Service-level
 * restrictions are reported on goodsCategory. All violations are returned.
 */
export function validateGoodsDeclaration(
  declaration: Partial<GoodsDeclarationInput> | null | undefined,
  serviceLevel: string,
): ValidationResult {
  const errors: FieldError[] = []
  const category = declaration?.category
  const knownCategory = (GOODS_CATEGORIES as readonly unknown[]).includes(category)

  if (!knownCategory) errors.push({ field: 'goodsCategory', message: GOODS_MESSAGES.category })
  if (typeof declaration?.hsCode !== 'string' || !HS_CODE.test(declaration.hsCode)) {
    errors.push({ field: 'hsCode', message: GOODS_MESSAGES.hsCode })
  }
  const value = declaration?.declaredValue
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    errors.push({ field: 'declaredValue', message: GOODS_MESSAGES.declaredValue })
  }
  if (typeof declaration?.currency !== 'string' || !CURRENCY.test(declaration.currency)) {
    errors.push({ field: 'currency', message: GOODS_MESSAGES.currency })
  }

  if (category === 'Dangerous goods') {
    if (typeof declaration?.unNumber !== 'string' || declaration.unNumber.trim() === '') {
      errors.push({ field: 'unNumber', message: GOODS_MESSAGES.unNumber })
    }
    if (serviceLevel === 'Economy') errors.push({ field: 'goodsCategory', message: GOODS_MESSAGES.dangerousEconomy })
  }
  if (category === 'Perishables' && serviceLevel !== 'Express') {
    errors.push({ field: 'goodsCategory', message: GOODS_MESSAGES.perishablesExpress })
  }
  return { valid: errors.length === 0, errors }
}

/** Builds the stored declaration from input that already passed validation. */
export function toGoodsDeclaration(input: GoodsDeclarationInput): GoodsDeclaration {
  const declaration: GoodsDeclaration = {
    category: input.category as GoodsCategory,
    hsCode: input.hsCode,
    declaredValue: input.declaredValue,
    currency: input.currency,
  }
  if (declaration.category === 'Dangerous goods') declaration.unNumber = input.unNumber!.trim()
  return declaration
}
