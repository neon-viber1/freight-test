import { expect, type Page } from '@playwright/test'

export const USERS = {
  shipper: { email: 'shipper@demo.test', password: 'demo-shipper', name: 'Sam Shipper (Shipper)' },
  dispatcher: { email: 'dispatcher@demo.test', password: 'demo-dispatcher', name: 'Dana Dispatcher (Dispatcher)' },
} as const

/** Opens /signin (a fresh page load resets all in-memory demo data) and signs in as a demo user. */
export async function signIn(page: Page, who: keyof typeof USERS) {
  await page.goto('/signin')
  await page.getByLabel('Email').fill(USERS[who].email)
  await page.getByLabel('Password').fill(USERS[who].password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Bookings' })).toBeVisible()
  await expect(page.getByTestId('current-user')).toHaveText(USERS[who].name)
}

const pad = (n: number) => String(n).padStart(2, '0')
const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Real-clock values: ready date today, pickup window 5 days ahead for 3 hours (datetime-local format). */
export function futurePickup() {
  const start = new Date(Date.now() + 5 * 24 * 3600 * 1000)
  const end = new Date(start.getTime() + 3 * 3600 * 1000)
  const dt = (d: Date) => `${local(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  return { readyDate: local(new Date()), start: dt(start), end: dt(end) }
}

/** Quotes Rotterdam to Hamburg (one 10x10x10 cm, 10 kg package) using in-app navigation. */
export async function getQuotes(page: Page) {
  await page.getByRole('link', { name: 'Quotes' }).click()
  await expect(page.getByRole('heading', { name: 'Quotes', exact: true })).toBeVisible()
  await page.getByLabel('Origin').selectOption('Rotterdam')
  await page.getByLabel('Destination').selectOption('Hamburg')
  await page.getByLabel('Ready date').fill(futurePickup().readyDate)
  await page.getByLabel('Length (cm) (package 1)').fill('10')
  await page.getByLabel('Width (cm) (package 1)').fill('10')
  await page.getByLabel('Height (cm) (package 1)').fill('10')
  await page.getByLabel('Weight (kg) (package 1)').fill('10')
  await page.getByRole('button', { name: 'Get quotes' }).click()
  await expect(page.getByRole('listitem', { name: 'Standard quote' })).toBeVisible()
}

/** Quote, choose Standard, fill the review form and confirm. Returns the booking reference. */
export async function bookShipment(page: Page, shipperReference = 'REF-900') {
  await getQuotes(page)
  await page.getByRole('button', { name: 'Book this quote (Standard)' }).click()
  await expect(page.getByRole('heading', { name: 'Review booking' })).toBeVisible()
  const { start, end } = futurePickup()
  await page.getByLabel('Shipper reference').fill(shipperReference)
  await page.getByLabel('Pickup contact name').fill('Pat Pickup')
  await page.getByLabel('Pickup contact phone or email').fill('pat@example.test')
  await page.getByLabel('Pickup window start').fill(start)
  await page.getByLabel('Pickup window end').fill(end)
  await page.getByLabel('HS code').fill('847130')
  await page.getByLabel('Declared value').fill('1000')
  await page.getByRole('button', { name: 'Confirm booking' }).click()
  const heading = page.getByRole('heading', { name: /^Booking FRT-\d{6} confirmed$/ })
  await expect(heading).toBeVisible()
  return ((await heading.textContent()) ?? '').replace(/^Booking (\S+) confirmed$/, '$1')
}
