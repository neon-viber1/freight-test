import { GOODS_MESSAGES, toGoodsDeclaration, validateGoodsDeclaration } from './goods'
import type { GoodsDeclarationInput } from './goods'

const valid: GoodsDeclarationInput = { category: 'General', hsCode: '847130', declaredValue: 1000, currency: 'EUR' }
const errorsOf = (patch: Partial<GoodsDeclarationInput>, level = 'Standard') =>
  validateGoodsDeclaration({ ...valid, ...patch }, level).errors

describe('validateGoodsDeclaration', () => {
  it('accepts a valid declaration for every category and level where allowed', () => {
    expect(validateGoodsDeclaration(valid, 'Economy')).toEqual({ valid: true, errors: [] })
    expect(errorsOf({ category: 'Electronics' }, 'Economy')).toEqual([])
    expect(errorsOf({ category: 'Perishables' }, 'Express')).toEqual([])
    expect(errorsOf({ category: 'Dangerous goods', unNumber: 'UN1203' }, 'Standard')).toEqual([])
    expect(errorsOf({ category: 'Dangerous goods', unNumber: 'UN1203' }, 'Express')).toEqual([])
  })

  it('rejects an unknown, blank or missing category', () => {
    const expected = [{ field: 'goodsCategory', message: GOODS_MESSAGES.category }]
    expect(errorsOf({ category: 'Weapons' })).toEqual(expected)
    expect(errorsOf({ category: '' })).toEqual(expected)
    expect(errorsOf({ category: 'general' })).toEqual(expected)
    expect(validateGoodsDeclaration(null, 'Standard').errors).toContainEqual(expected[0])
  })

  describe('HS code', () => {
    it.each(['123456', '1234567', '12345678', '123456789', '1234567890'])('accepts %s', (hsCode) => {
      expect(errorsOf({ hsCode })).toEqual([])
    })
    it.each([
      ['5 digits', '12345'],
      ['11 digits', '12345678901'],
      ['letters', 'ABCDEF'],
      ['mixed letters', '8471A0'],
      ['dots', '8471.30'],
      ['spaces inside', '8471 30'],
      ['leading space', ' 847130'],
      ['trailing newline', '847130\n'],
      ['empty', ''],
    ])('rejects %s', (_n, hsCode) => {
      expect(errorsOf({ hsCode })).toEqual([{ field: 'hsCode', message: 'HS code must be 6 to 10 digits.' }])
    })
    it('rejects a non-string HS code', () => {
      expect(errorsOf({ hsCode: 847130 as unknown as string })).toHaveLength(1)
    })
  })

  it.each([0, -5, NaN, Infinity])('rejects declared value %s', (declaredValue) => {
    expect(errorsOf({ declaredValue })).toEqual([{ field: 'declaredValue', message: 'Declared value must be greater than 0.' }])
  })

  it.each(['eur', 'EU', 'EURO', '', 'E1R'])('rejects currency %j', (currency) => {
    expect(errorsOf({ currency })).toEqual([
      { field: 'currency', message: 'Currency must be a 3-letter ISO code, for example EUR.' },
    ])
  })

  it('requires a UN number for Dangerous goods', () => {
    const expected = [{ field: 'unNumber', message: 'Dangerous goods require a UN number.' }]
    expect(errorsOf({ category: 'Dangerous goods' })).toEqual(expected)
    expect(errorsOf({ category: 'Dangerous goods', unNumber: '  ' })).toEqual(expected)
  })

  it('does not require or reject a UN number on other categories', () => {
    expect(errorsOf({ category: 'General', unNumber: 'UN1203' })).toEqual([])
  })

  it('blocks Dangerous goods for Economy', () => {
    expect(errorsOf({ category: 'Dangerous goods', unNumber: 'UN1203' }, 'Economy')).toEqual([
      { field: 'goodsCategory', message: 'Dangerous goods cannot be shipped with Economy service.' },
    ])
  })

  it.each(['Economy', 'Standard'])('rejects Perishables on %s', (level) => {
    expect(errorsOf({ category: 'Perishables' }, level)).toEqual([
      { field: 'goodsCategory', message: 'Perishables require Express service.' },
    ])
  })

  it('returns every violation at once', () => {
    const r = validateGoodsDeclaration(
      { category: 'Dangerous goods', hsCode: '12', declaredValue: 0, currency: 'x' },
      'Economy',
    )
    expect(r.valid).toBe(false)
    expect(r.errors.map((e) => e.field)).toEqual(['hsCode', 'declaredValue', 'currency', 'unNumber', 'goodsCategory'])
  })
})

describe('toGoodsDeclaration', () => {
  it('keeps the UN number only for Dangerous goods', () => {
    expect(toGoodsDeclaration({ ...valid, unNumber: 'UN1203' })).toEqual(valid)
    expect(toGoodsDeclaration({ ...valid, category: 'Dangerous goods', unNumber: ' UN1203 ' })).toEqual({
      ...valid,
      category: 'Dangerous goods',
      unNumber: 'UN1203',
    })
  })
})
