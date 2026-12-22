import { expect, test } from '@playwright/test'
import { authToken, login, nav } from './helpers'

test.describe('role-based access', () => {
  test('staff only see the areas their role allows', async ({ page }) => {
    await login(page, 'staff')
    for (const name of ['Dashboard', 'Orders', 'Products', 'Inventory']) {
      await expect(nav(page).getByRole('link', { name })).toBeVisible()
    }
    for (const name of ['Analytics', 'Customers', 'Team']) {
      await expect(nav(page).getByRole('link', { name })).toHaveCount(0)
    }
  })

  test('deep-linking to a forbidden page shows the access-denied screen', async ({ page }) => {
    await login(page, 'staff')
    await page.goto('/analytics')
    await expect(page.getByRole('heading', { name: "You don't have access to this page" })).toBeVisible()
    await page.goto('/team')
    await expect(page.getByRole('heading', { name: "You don't have access to this page" })).toBeVisible()
  })

  test('the API enforces permissions even when the UI is bypassed', async ({ page }) => {
    await login(page, 'staff')
    const token = await authToken(page)
    const status = await page.evaluate(async (t) => (await fetch('/api/team', { headers: { Authorization: `Bearer ${t}` } })).status, token)
    expect(status).toBe(403)
  })

  test('managers can edit products but not delete them', async ({ page }) => {
    await login(page, 'manager')
    await page.goto('/products')
    await expect(page.getByRole('link', { name: 'Add product' })).toBeVisible()
    await page.getByRole('button', { name: /^Actions for / }).first().click()
    await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0)
  })
})
