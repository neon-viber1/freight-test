import { expect, test } from '@playwright/test'
import { bookShipment, signIn } from './helpers'

test.describe('public tracking', () => {
  test('anonymous lookup shows status and timeline, never consignee data', async ({ page }) => {
    await page.goto('/track')
    await expect(page.getByTestId('current-user')).toHaveCount(0)
    const input = page.getByLabel('Tracking number')

    await input.fill('nonsense')
    await page.getByRole('button', { name: 'Track' }).click()
    await expect(page.getByRole('alert')).toHaveText('Enter a valid tracking number, for example REF-001.')

    await input.fill('REF-999')
    await page.getByRole('button', { name: 'Track' }).click()
    await expect(page.getByRole('alert')).toHaveText('No shipment found for this tracking number.')

    await input.fill('ref-001')
    await page.getByRole('button', { name: 'Track' }).click()
    const result = page.getByRole('region', { name: 'Tracking result' })
    await expect(result.getByRole('heading', { name: 'REF-001' })).toBeVisible()
    await expect(result.getByTestId('track-status')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Example Imports Ltd')
    await expect(page.locator('body')).not.toContainText('Demo Traders BV')
  })

  test('a new booking is trackable and advancing time adds timeline events', async ({ page }) => {
    await signIn(page, 'shipper')
    await bookShipment(page, 'REF-903')

    await page.getByRole('link', { name: 'Track a shipment' }).click()
    await page.getByLabel('Tracking number').fill('REF-903')
    await page.getByRole('button', { name: 'Track' }).click()
    const result = page.getByRole('region', { name: 'Tracking result' })
    await expect(result.getByRole('heading', { name: 'REF-903' })).toBeVisible()
    await expect(result.getByTestId('track-status')).toHaveText('Booked')
    const events = result.getByRole('list', { name: 'Timeline' }).getByRole('listitem')
    const before = await events.count()

    await page.getByRole('link', { name: 'Tracking', exact: true }).click()
    await page.getByLabel('Hours to advance').fill('24')
    await page.getByRole('button', { name: 'Advance time' }).click()
    await expect(page.getByText(/\d+ tracking events? added/)).toBeVisible()

    await page.getByRole('link', { name: 'Track a shipment' }).click()
    await page.getByLabel('Tracking number').fill('REF-903')
    await page.getByRole('button', { name: 'Track' }).click()
    await expect(result.getByRole('list', { name: 'Timeline' }).getByRole('listitem')).not.toHaveCount(before)
  })
})
