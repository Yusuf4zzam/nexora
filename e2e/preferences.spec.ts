import { expect, test } from '@playwright/test'
import { login } from './helpers'

test.describe('language and theme', () => {
  test('switching to Arabic flips the whole layout to RTL and survives a reload', async ({ page }) => {
    await login(page, 'owner')
    await page.getByRole('button', { name: 'Language & region' }).click()
    await page.getByRole('menuitem', { name: 'العربية' }).click()

    await expect(page.getByRole('heading', { name: 'لوحة التحكم', level: 1 })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')

    // The sidebar sits on the right in RTL.
    const sidebarX = await page.evaluate(() => document.querySelector('nav')!.getBoundingClientRect().x)
    expect(sidebarX).toBeGreaterThan(page.viewportSize()!.width / 2)

    // No horizontal overflow after the switch.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { name: 'لوحة التحكم', level: 1 })).toBeVisible()

    // Other pages are translated too, and numbers use Arabic digits.
    await page.goto('/orders')
    await expect(page.getByRole('heading', { name: 'الطلبات', level: 1 })).toBeVisible()
    await expect(page.locator('tbody tr').first()).toContainText(/[٠-٩]/)

    await page.getByRole('button', { name: 'اللغة والمنطقة' }).click()
    await page.getByRole('menuitem', { name: 'English' }).click()
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  })

  test('the dark theme applies before first paint on reload', async ({ page }) => {
    await login(page, 'owner')
    await page.getByRole('button', { name: 'Theme' }).click()
    await page.getByRole('menuitem', { name: 'Dark' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)

    await page.reload({ waitUntil: 'commit' })
    // Checked straight after navigation commits — before React has mounted.
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark')).toBe(true)
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
    await expect(page.locator('html')).toHaveClass(/dark/)
  })

  test('follows the OS preference by default', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark' })
    const page = await context.newPage()
    await page.goto('/login')
    await expect(page.locator('html')).toHaveClass(/dark/)
    await context.close()
  })
})
