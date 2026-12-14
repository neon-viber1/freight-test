/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../../App'
import { SessionProvider } from '../../auth'
import { mockShipmentRepository, type MockShipment } from '../../mock'
import { resetDemo } from '../../tracking'
import { BillOfLading } from './BillOfLading'
import { ShippingLabel } from './ShippingLabel'

async function renderAt(path: string, role: 'Shipper' | 'Dispatcher' = 'Dispatcher') {
  const username = role === 'Shipper' ? 'shipper@demo.test' : 'dispatcher@demo.test'
  window.sessionStorage.setItem('freight.session', JSON.stringify({ username, displayName: 'X', role }))
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionProvider><App /></SessionProvider>
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1 })
}

let shipment: MockShipment
beforeEach(async () => {
  window.sessionStorage.clear()
  resetDemo()
  shipment = (await mockShipmentRepository.getById('shp-007'))!
})

describe('ShippingLabel', () => {
  it('renders tracking number, barcode, parties, packages and watermark', () => {
    const { container } = render(<ShippingLabel shipment={shipment} />)
    const root = container.querySelector('article')!
    expect(root).toHaveClass('print-page', 'print-label')
    expect(screen.getByRole('heading', { level: 1, name: 'REF-007' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Synthetic barcode for REF-007' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ship from' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Ship to' })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3) // header, one package, total
    expect(screen.getByText('Chargeable weight: 12 kg')).toBeInTheDocument()
    expect(screen.getByTestId('synthetic-watermark')).toHaveTextContent('SYNTHETIC')
  })
  it('omits missing optional lines instead of printing undefined', () => {
    const { container } = render(<ShippingLabel shipment={{ ...shipment, serviceLevel: undefined, carrierId: undefined }} />)
    expect(container.textContent).not.toContain('undefined')
  })
})

describe('BillOfLading', () => {
  it('renders title, two parties columns, package table and watermark', () => {
    const { container } = render(<BillOfLading shipment={shipment} />)
    expect(container.querySelector('article')).toHaveClass('print-page', 'print-bol')
    expect(screen.getByRole('heading', { level: 1, name: 'Bill of Lading' })).toBeInTheDocument()
    const parties = container.querySelector('.bol-parties')!
    expect(within(parties as HTMLElement).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Shipper', 'Consignee'])
    expect(screen.getByRole('img', { name: 'Synthetic barcode for REF-007' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Dimensions (cm)' })).toBeInTheDocument()
    expect(screen.getByText('Total chargeable weight: 12 kg')).toBeInTheDocument()
    expect(screen.getByTestId('synthetic-watermark')).toBeInTheDocument()
  })
  it('omits missing optional lines instead of printing undefined', () => {
    const { container } = render(<BillOfLading shipment={{ ...shipment, serviceLevel: undefined }} />)
    expect(container.textContent).not.toContain('undefined')
    expect(screen.queryByText('Service level')).not.toBeInTheDocument()
  })
})

describe('print routes', () => {
  it('render the label and bill of lading with the chrome hidden for print', async () => {
    await renderAt('/shipments/shp-007/label')
    expect(screen.getByRole('article', { name: 'Shipping label' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveClass('no-print')
    expect(screen.getByRole('status').closest('.simulation-banner')).toHaveClass('no-print')
    expect(screen.getByRole('button', { name: 'Print' }).parentElement).toHaveClass('no-print')
    expect(document.querySelector('header.shell-header')).toHaveClass('no-print')
  })
  it('renders the bill of lading route', async () => {
    await renderAt('/shipments/shp-007/bill-of-lading')
    expect(screen.getByRole('article', { name: 'Bill of lading' })).toBeInTheDocument()
  })
  it.each(['label', 'bill-of-lading'])('shows not-found without a document for unknown ids (%s)', async (kind) => {
    await renderAt(`/shipments/nope/${kind}`)
    expect(screen.getByRole('heading', { name: 'Shipment not found' })).toBeInTheDocument()
    expect(screen.queryByTestId('synthetic-watermark')).not.toBeInTheDocument()
  })
  it('hides documents for a shipper who does not own the shipment', async () => {
    const foreign = (await mockShipmentRepository.list()).find((x) => x.ownerUsername !== 'shipper@demo.test')!
    await renderAt(`/shipments/${foreign.id}/label`, 'Shipper')
    expect(screen.getByRole('heading', { name: 'Shipment not found' })).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
})

describe('detail page actions', () => {
  it('links to both print pages in the same tab so the sessionStorage session is kept', async () => {
    await renderAt('/shipments/shp-007')
    await screen.findByRole('heading', { level: 1, name: 'REF-007' })
    const label = screen.getByRole('link', { name: 'Print label' })
    expect(label).toHaveAttribute('href', '/shipments/shp-007/label')
    expect(label).not.toHaveAttribute('target')
    expect(screen.getByRole('link', { name: 'Print bill of lading' })).toHaveAttribute('href', '/shipments/shp-007/bill-of-lading')
  })
})

describe('print stylesheet', () => {
  it('hides .no-print inside @media print and sets page sizes', () => {
    const css = readFileSync('src/features/print/print.css', 'utf8')
    const media = css.slice(css.indexOf('@media print'))
    expect(media).toMatch(/\.no-print\s*{\s*display:\s*none\s*!important/)
    expect(css).toMatch(/@page label\s*{\s*size:\s*100mm 150mm/)
    expect(css).toMatch(/@page bol\s*{\s*size:\s*A4/)
  })
  it('keeps the printed bill of lading inside the A4 page margins and lets long package lists flow onto more pages', () => {
    const css = readFileSync('src/features/print/print.css', 'utf8')
    const margin = Number(/@page bol\s*{[^}]*margin:\s*(\d+)mm/.exec(css)![1])
    const media = css.slice(css.indexOf('@media print'))
    const rule = /\.print-bol\s*{([^}]*)}/.exec(media)![1]
    const width = Number(/(?:^|[\s;])width:\s*(\d+)mm/.exec(rule)![1])
    const minHeight = Number(/min-height:\s*(\d+)mm/.exec(rule)![1])
    expect(width).toBeLessThanOrEqual(210 - 2 * margin)
    expect(minHeight).toBeLessThanOrEqual(297 - 2 * margin)
    expect(rule).not.toMatch(/(?:^|[\s;])height:/)
  })
  it('repeats the watermark on every printed page by fixing it in print', () => {
    const css = readFileSync('src/features/print/print.css', 'utf8')
    const media = css.slice(css.indexOf('@media print'))
    expect(media).toMatch(/\.synthetic-watermark\s*{[^}]*position:\s*fixed/)
  })
  it('does not clip long documents in print: no fixed height, overflow visible', () => {
    const css = readFileSync('src/features/print/print.css', 'utf8')
    const media = css.slice(css.indexOf('@media print'))
    expect(media).toMatch(/\.print-page\s*{[^}]*overflow:\s*visible/)
    expect(/\.print-label\s*{([^}]*)}/.exec(media)![1]).not.toMatch(/(?:^|[\s;])height:/)
    expect(/\.print-label\s*{([^}]*)}/.exec(media)![1]).toMatch(/min-height:\s*150mm/)
  })
})
