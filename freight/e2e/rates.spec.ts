import { expect, test } from '@playwright/test'
import { getQuotes, signIn } from './helpers'

const STANDARD = 'Rotterdam – Hamburg Standard rate (EUR/kg)'

test('dispatcher edits a base rate, it drives quotes, and reset restores the seed', async ({ page }) => {
  await signIn(page, 'dispatcher')
  await page.getByRole('link', { name: 'Rate card' }).click()
  await expect(page.getByRole('heading', { name: 'Rate card' })).toBeVisible()
  const field = page.getByLabel(STANDARD)
  await expect(field).toHaveValue('1.20')

  await field.fill('-1')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toContainText('must not be negative')

  await field.fill('2.00')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Rate card saved' })).toBeVisible()

  // In-app navigation keeps the in-memory rate card.
  await getQuotes(page)
  await expect(page.getByRole('listitem', { name: 'Standard quote' })).toContainText('EUR 22.40')

  await page.getByRole('link', { name: 'Rate card' }).click()
  await expect(field).toHaveValue('2.00')
  await page.getByRole('button', { name: 'Reset to seed' }).click()
  await expect(field).toHaveValue('1.20')
  await getQuotes(page)
  await expect(page.getByRole('listitem', { name: 'Standard quote' })).toContainText('EUR 13.44')
})
