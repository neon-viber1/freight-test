import { expect, test } from '@playwright/test'
import { bookShipment, signIn } from './helpers'

test('shipper cancels a booking with a reason', async ({ page }) => {
  await signIn(page, 'shipper')
  await bookShipment(page, 'REF-902')
  await page.getByRole('link', { name: 'Shipments', exact: true }).first().click()
  await page.getByRole('link', { name: 'REF-902' }).click()
  await expect(page.getByRole('heading', { name: 'REF-902' })).toBeVisible()

  await page.getByRole('button', { name: 'Cancel booking' }).click()
  await page.getByLabel('Cancellation reason').fill('abc')
  await page.getByRole('button', { name: 'Confirm cancellation' }).click()
  await expect(page.getByRole('alert')).toHaveText('Cancellation reason must be at least 5 characters.')

  await page.getByLabel('Cancellation reason').fill('Customer changed plans')
  await page.getByRole('button', { name: 'Confirm cancellation' }).click()
  await expect(page.getByText('Reason: Customer changed plans')).toBeVisible()
  await expect(page.getByText('Cancelled', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Edit booking' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Cancel booking' })).toBeDisabled()
  await expect(page.getByText('Booking is cancelled and can no longer be changed.')).toBeVisible()

  // The cancelled shipment stays in the list.
  await page.getByRole('link', { name: 'Back to shipments' }).click()
  await expect(page.getByRole('link', { name: 'REF-902' })).toBeVisible()
})
