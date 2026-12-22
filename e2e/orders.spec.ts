import { expect, test } from '@playwright/test'
import { login } from './helpers'

test.describe('orders', () => {
  test('filters, searches and updates the status of an order', async ({ page }) => {
    await login(page, 'manager')
    await page.goto('/orders?status=pending')
    const rows = page.locator('tbody tr')
    await expect(rows.first()).toBeVisible()
    await expect(rows.first().getByText('Pending').first()).toBeVisible()

    const number = (await rows.first().getByRole('link').first().textContent())!.trim()
    await page.getByRole('button', { name: `Update status of order ${number}` }).click()
    await page.getByRole('menuitem', { name: 'Processing' }).click()
    await expect(page.getByText(`Order ${number} is now Processing`)).toBeVisible()

    // It leaves the "pending" filter and shows up as processing in search.
    await page.goto(`/orders?q=${number}`)
    await expect(page.locator('tbody tr')).toHaveCount(1)
    await expect(page.locator('tbody tr').getByText('Processing')).toBeVisible()
  })

  test('cancelling requires confirmation', async ({ page }) => {
    await login(page, 'owner')
    await page.goto('/orders?status=processing')
    const row = page.locator('tbody tr').first()
    const number = (await row.getByRole('link').first().textContent())!.trim()
    await page.getByRole('button', { name: `Update status of order ${number}` }).click()
    await page.getByRole('menuitem', { name: 'Cancelled' }).click()

    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('returned to stock')
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(row.getByText('Processing').first()).toBeVisible()

    await page.getByRole('button', { name: `Update status of order ${number}` }).click()
    await page.getByRole('menuitem', { name: 'Cancelled' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Mark as Cancelled' }).click()
    await expect(page.getByText(`Order ${number} is now Cancelled`)).toBeVisible()
  })

  test('opens an order and paginates', async ({ page }) => {
    await login(page, 'owner')
    await page.goto('/orders')
    await page.getByRole('button', { name: 'Next page' }).click()
    await expect(page).toHaveURL(/page=2/)
    await page.locator('tbody tr').first().click()
    await expect(page).toHaveURL(/\/orders\/.+/)
    await expect(page.getByRole('heading', { name: 'Shipping address' })).toBeVisible()
  })

  test('exports the filtered orders as CSV', async ({ page }) => {
    await login(page, 'owner')
    await page.goto('/orders?status=delivered')
    await expect(page.locator('tbody tr').first()).toBeVisible()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^nexora-orders-\d{4}-\d{2}-\d{2}\.csv$/)
    const fs = await import('node:fs/promises')
    const text = await fs.readFile(await file.path(), 'utf8')
    const lines = text.replace(/^\uFEFF/, '').split('\r\n')
    expect(lines[0]).toContain('Order')
    expect(lines.length).toBeGreaterThan(5)
    for (const line of lines.slice(1)) expect(line).toContain('Delivered')
  })
})
