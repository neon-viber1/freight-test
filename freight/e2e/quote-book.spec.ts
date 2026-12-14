import { expect, test } from '@playwright/test'
import { bookShipment, futurePickup, getQuotes, signIn } from './helpers'

test.describe('quote and book', () => {
  test('quotes Rotterdam to Hamburg and books the Standard quote', async ({ page }) => {
    await signIn(page, 'shipper')
    await getQuotes(page)
    await expect(page.getByRole('listitem', { name: 'Standard quote' })).toContainText('EUR 13.44')

    const reference = await bookShipment(page, 'REF-900')
    expect(reference).toBe('FRT-000001')
    await expect(page.getByText('Confirmed', { exact: true })).toBeVisible()
    await expect(page.getByRole('definition').filter({ hasText: 'REF-900' })).toBeVisible()
    await expect(page.getByRole('definition').filter({ hasText: 'EUR 13.44' })).toBeVisible()
  })

  test('missing pickup window is rejected inline without confirming', async ({ page }) => {
    await signIn(page, 'shipper')
    await getQuotes(page)
    await page.getByRole('button', { name: 'Book this quote (Standard)' }).click()
    await page.getByLabel('Shipper reference').fill('REF-901')
    await page.getByLabel('Pickup contact name').fill('Pat Pickup')
    await page.getByLabel('Pickup contact phone or email').fill('pat@example.test')
    await page.getByLabel('HS code').fill('847130')
    await page.getByLabel('Declared value').fill('1000')
    await page.getByRole('button', { name: 'Confirm booking' }).click()
    await expect(page.getByRole('alert')).toContainText('Pickup window is required')
    await expect(page.getByRole('heading', { name: 'Review booking' })).toBeVisible()
    // Fixing the window then succeeds.
    const { start, end } = futurePickup()
    await page.getByLabel('Pickup window start').fill(start)
    await page.getByLabel('Pickup window end').fill(end)
    await page.getByRole('button', { name: 'Confirm booking' }).click()
    await expect(page.getByRole('heading', { name: 'Booking FRT-000001 confirmed' })).toBeVisible()
  })
})
