import { expect, test } from '@playwright/test'
import { authToken, login } from './helpers'

test.describe('loading, error and responsive states', () => {
  test('server errors show an inline error with a working retry', async ({ page }) => {
    await login(page, 'owner')
    await page.goto('/settings/general')
    await page.getByRole('switch', { name: 'Simulate server errors' }).click()
    await expect(page.getByRole('switch', { name: 'Simulate server errors' })).toBeChecked()

    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Orders' }).click()
    await expect(page.getByText(/Simulated server failure/).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()

    // Turn the flag off through the API (the settings page itself is also failing now).
    const token = await authToken(page)
    await page.evaluate(
      (t) => fetch('/api/demo/flags', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` }, body: JSON.stringify({ forceErrors: false, slowNetwork: false }) }),
      token,
    )
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.locator('tbody tr').first()).toBeVisible()
  })

  test('shows skeletons while a slow network loads', async ({ page }) => {
    await login(page, 'owner')
    await page.goto('/settings/general')
    await page.getByRole('switch', { name: 'Simulate slow network' }).click()
    await expect(page.getByRole('switch', { name: 'Simulate slow network' })).toBeChecked()
    await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Products' }).click()
    await expect(page.locator('[data-slot="skeleton"]').first()).toBeVisible()
    await expect(page.locator('tbody tr a').first()).toBeVisible({ timeout: 10_000 })
  })

  test('mobile: navigation lives in a drawer and nothing overflows horizontally', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await context.newPage()
    await login(page, 'owner')
    await expect(page.getByRole('navigation', { name: 'Primary navigation' })).toBeHidden()
    for (const path of ['/', '/orders', '/products', '/inventory', '/customers', '/analytics', '/team', '/settings/general']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `overflow on ${path}`).toBe(true)
    }
    await page.getByRole('button', { name: 'Open navigation menu' }).click()
    await page.getByRole('dialog').getByRole('link', { name: 'Orders' }).click()
    await expect(page).toHaveURL(/\/orders$/)
    await context.close()
  })

  test('unknown routes show a friendly 404', async ({ page }) => {
    await login(page, 'owner')
    await page.goto('/this/does/not/exist')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  })
})
