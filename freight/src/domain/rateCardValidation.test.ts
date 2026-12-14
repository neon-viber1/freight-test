import { validateFuelPercent, validateRateInput } from './rateCardValidation'

describe('validateRateInput', () => {
  it.each([
    ['1.20', 120],
    ['0.01', 1],
    ['10000', 1000000],
    [' 2 ', 200],
    ['2.5', 250],
  ])('accepts %s as %i minor', (raw, minor) => {
    expect(validateRateInput(raw)).toEqual({ valid: true, value: minor })
  })

  it.each([
    ['', 'is required'],
    ['   ', 'is required'],
    ['-1', 'must not be negative'],
    ['-0.01', 'must not be negative'],
    ['abc', 'must be a number'],
    ['1e3', 'must be a number'],
    ['12,5', 'must be a number'],
    ['NaN', 'must be a number'],
    ['Infinity', 'must be a number'],
    ['0', 'must be greater than 0'],
    ['0.00', 'must be greater than 0'],
    ['1.234', 'at most 2 decimal places'],
    ['10000.01', 'must be at most 10000'],
  ])('rejects %j', (raw, error) => {
    expect(validateRateInput(raw)).toEqual({ valid: false, error })
  })
})

describe('validateFuelPercent', () => {
  it.each([
    ['0', 0],
    ['12', 12],
    ['100', 100],
    ['12.5', 12.5],
  ])('accepts %s', (raw, value) => {
    expect(validateFuelPercent(raw)).toEqual({ valid: true, value })
  })

  it.each([
    ['', 'is required'],
    ['-5', 'must not be negative'],
    ['101', 'must be at most 100'],
    ['abc', 'must be a number'],
    ['1e1', 'must be a number'],
    ['12.345', 'at most 2 decimal places'],
  ])('rejects %j', (raw, error) => {
    expect(validateFuelPercent(raw)).toEqual({ valid: false, error })
  })
})
