import { expect, test } from '@playwright/test'
import { signIn } from './helpers'

test.describe('login', () => {
  test('shipper signs in, keeps the session on reload and signs out', async ({ page }) => {
    await signIn(page, 'shipper')
    await expect(page.getByRole('link', { name: 'Rate card' })).toHaveCount(0)
    await page.reload()
    await expect(page.getByTestId('current-user')).toHaveText('Sam Shipper (Shipper)')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
    await expect(page.getByTestId('current-user')).toHaveCount(0)
  })

  test('wrong password is rejected with a generic message', async ({ page }) => {
    await page.goto('/signin')
    await page.getByLabel('Email').fill('shipper@demo.test')
    await page.getByLabel('Password').fill('wrong')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toHaveText('Invalid email or password')
    await expect(page.getByTestId('current-user')).toHaveCount(0)
  })

  test('dispatcher sees the Rate card link; shippers are denied /rates', async ({ page }) => {
    await signIn(page, 'dispatcher')
    await expect(page.getByRole('link', { name: 'Rate card' })).toBeVisible()
    await page.getByRole('button', { name: 'Sign out' }).click()
    await page.getByLabel('Email').fill('shipper@demo.test')
    await page.getByLabel('Password').fill('demo-shipper')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('heading', { name: 'Bookings' })).toBeVisible()
    await page.goto('/rates')
    await expect(page.getByText('Access denied')).toBeVisible()
  })
})
