import { computeTotals, fieldId, firstErrorKey, initialFormState, toDateInput, validateForm } from './quoteFormModel'

const today = new Date(2026, 5, 10, 12)
const row = { lengthCm: '10', widthCm: '10', heightCm: '10', weightKg: '2' }

describe('quoteFormModel', () => {
  it('ignores blank and invalid rows in totals (no NaN)', () => {
    const t = computeTotals([row, { lengthCm: '', widthCm: 'x', heightCm: '', weightKg: '' }])
    expect(t).toEqual({ packageCount: 1, actualWeightKg: 2, chargeableWeightKg: 2 })
  })

  it('maps domain validation errors to indexed field keys', () => {
    const form = { origin: 'Rotterdam', destination: 'Hamburg', readyDate: '2026-06-10', packages: [row, { ...row, weightKg: '0' }, { ...row, lengthCm: '' }] }
    const { errors, packages } = validateForm(form, today)
    expect(Object.keys(errors).sort()).toEqual(['packages[1].weightKg', 'packages[2].lengthCm'])
    expect(packages).toHaveLength(1)
  })

  it('reports required fields, identical lane and past ready date', () => {
    expect(Object.keys(validateForm(initialFormState(), today).errors)).toContain('origin')
    const same = validateForm({ origin: 'Genoa', destination: 'Genoa', readyDate: '2026-06-09', packages: [row] }, today)
    expect(same.errors.destination).toMatch(/differ/)
    expect(same.errors.readyDate).toMatch(/past/)
  })

  it('finds the first invalid field and builds DOM ids', () => {
    expect(firstErrorKey({ readyDate: 'x', 'packages[0].weightKg': 'y' }, 1)).toBe('readyDate')
    expect(fieldId('packages[1].weightKg')).toBe('quote-packages-1-weightKg')
    expect(toDateInput(today)).toBe('2026-06-10')
  })
})
