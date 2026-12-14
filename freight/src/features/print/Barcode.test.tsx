import { render, screen } from '@testing-library/react'
import { Barcode, encodeSyntheticBars } from './Barcode'

describe('Barcode', () => {
  it('is deterministic and value-dependent', () => {
    expect(encodeSyntheticBars('REF-001')).toEqual(encodeSyntheticBars('REF-001'))
    expect(encodeSyntheticBars('REF-001')).not.toEqual(encodeSyntheticBars('REF-002'))
  })
  it('rejects an empty value', () => {
    expect(() => encodeSyntheticBars('')).toThrow()
  })
  it('renders an svg with an accessible label and bars', () => {
    const { container } = render(<Barcode value="REF-001" />)
    expect(screen.getByRole('img', { name: 'Synthetic barcode for REF-001' }).tagName.toLowerCase()).toBe('svg')
    expect(container.querySelectorAll('rect').length).toBeGreaterThan(0)
  })
})
