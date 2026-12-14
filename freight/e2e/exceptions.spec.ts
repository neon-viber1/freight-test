import { expect, test } from '@playwright/test'
import { signIn } from './helpers'

async function raise(page: import('@playwright/test').Page, reference: string, type: string) {
  await page.getByRole('link', { name: 'Tracking', exact: true }).click()
  await page.getByLabel('Shipment').selectOption({ label: reference })
  await page.getByLabel('Exception type').selectOption({ label: type })
  await page.getByRole('button', { name: 'Raise exception' }).click()
  await expect(page.getByText(`${type} raised on ${reference}`)).toBeVisible()
}

test('exception raised on a shipper shipment notifies the shipper only', async ({ page }) => {
  await signIn(page, 'shipper')
  await expect(page.getByRole('link', { name: 'Notifications', exact: true })).toBeVisible()

  await raise(page, 'REF-004', 'Delay')
  await expect(page.getByRole('link', { name: 'Notifications, 1 unread' })).toBeVisible()
  await expect(page.getByTestId('bell-count')).toHaveText('1')

  await page.getByRole('link', { name: 'Notifications, 1 unread' }).click()
  await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible()
  const items = page.locator('.inbox-list li')
  await expect(items).toHaveCount(1)
  await expect(items.first()).toContainText('Delay')

  // The shipment timeline highlights the exception.
  await items.first().getByRole('link', { name: 'View shipment' }).click()
  await expect(page.getByRole('heading', { name: 'REF-004' })).toBeVisible()
  await expect(page.locator('li.timeline-exception[data-exception="true"]').first()).toContainText('Delay')

  // Second exception type, then filter by type.
  await raise(page, 'REF-013', 'Customs hold')
  await page.getByRole('link', { name: 'Notifications, 2 unread' }).click()
  await expect(items).toHaveCount(2)
  await page.getByLabel('Filter by type').selectOption({ label: 'Customs hold' })
  await expect(page).toHaveURL(/type=customs_hold/)
  await expect(items).toHaveCount(1)
  await expect(items.first()).toContainText('Customs hold')

  // Mark as read lowers the badge.
  await items.first().getByRole('button', { name: 'Mark as read' }).click()
  await expect(page.getByRole('link', { name: 'Notifications, 1 unread' })).toBeVisible()
  await page.getByRole('button', { name: 'Mark all as read' }).click()
  await expect(page.getByRole('link', { name: 'Notifications', exact: true })).toBeVisible()
  await expect(page.getByTestId('bell-count')).toHaveCount(0)
})

test('dispatcher does not see the shipper notification', async ({ page }) => {
  await signIn(page, 'shipper')
  await raise(page, 'REF-004', 'Delay')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await page.getByLabel('Email').fill('dispatcher@demo.test')
  await page.getByLabel('Password').fill('demo-dispatcher')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Bookings' })).toBeVisible()
  await expect(page.getByTestId('bell-count')).toHaveCount(0)
  await page.getByRole('link', { name: 'Notifications' }).click()
  await expect(page.getByText('No notifications.')).toBeVisible()
})
