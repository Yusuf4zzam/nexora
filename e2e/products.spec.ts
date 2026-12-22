import { expect, test } from '@playwright/test'
import { login } from './helpers'

test.describe('products', () => {
  test('creates, edits and deletes a product', async ({ page }) => {
    await login(page, 'admin')
    await page.goto('/products')
    await page.getByRole('link', { name: 'Add product' }).first().click()

    // Validation first.
    await page.getByRole('button', { name: 'Create product' }).click()
    await expect(page.getByText('Enter at least 2 characters.')).toBeVisible()

    await page.getByLabel(/Product name/).fill('E2E Canvas Tote')
    await page.locator('#price').fill('39.9')
    await page.locator('#cost').fill('14')
    await page.locator('#variant-0-name').fill('Natural')
    await page.locator('#variant-0-sku').fill('E2E-TOTE-NAT')
    await page.locator('#variant-0-price').fill('39.9')
    await page.locator('#variant-0-stock').fill('25')
    await page.getByRole('button', { name: 'Create product' }).click()

    await expect(page.getByRole('heading', { name: 'E2E Canvas Tote' })).toBeVisible()

    // Edit.
    await page.getByRole('link', { name: 'Edit' }).click()
    await page.getByLabel(/Product name/).fill('E2E Canvas Tote XL')
    await page.getByRole('button', { name: /Save changes/ }).click()
    await expect(page.getByText(/“E2E Canvas Tote XL” was updated/)).toBeVisible()

    // Searchable in the list, then delete with confirmation.
    await page.goto('/products?q=E2E-TOTE-NAT')
    await expect(page.locator('tbody tr')).toHaveCount(1)
    await page.getByRole('button', { name: 'Actions for E2E Canvas Tote XL' }).click()
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete product' }).click()
    await expect(page.getByText('Product deleted')).toBeVisible()
    await expect(page.getByText('No products match your filters')).toBeVisible()
  })

  test('adjusting stock shows up in the movement history', async ({ page }) => {
    await login(page, 'manager')
    await page.goto('/inventory')
    await page.getByRole('button', { name: /^Adjust stock for / }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Quantity').fill('7')
    await dialog.getByRole('button', { name: 'Update stock' }).click()
    await expect(page.getByText('Stock updated')).toBeVisible()
    await page.getByRole('tab', { name: 'Movement history' }).click()
    await expect(page.locator('tbody tr').first()).toContainText('+7')
  })
})
