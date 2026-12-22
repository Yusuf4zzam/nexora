import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { login, setUiPrefs } from './helpers'

const PAGES = ['/', '/orders', '/products', '/products/new', '/inventory', '/customers', '/analytics', '/team', '/notifications', '/settings/general', '/settings/profile', '/settings/appearance']

async function settle(page: Page) {
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(900) // chart entry animations
}

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  return results.violations.map((v) => `${v.id} (${v.impact}) ×${v.nodes.length}: ${v.nodes[0]?.target.join(' ')}`)
}

for (const mode of ['light', 'dark'] as const) {
  test(`no WCAG A/AA violations on any page — ${mode}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.emulateMedia({ colorScheme: mode })
    await login(page, 'owner')
    await setUiPrefs(page, { theme: mode })
    const failures: Record<string, string[]> = {}
    for (const path of PAGES) {
      await page.goto(path)
      await settle(page)
      const v = await scan(page)
      if (v.length) failures[path] = v
    }
    expect(failures).toEqual({})
  })
}

test('no WCAG A/AA violations in Arabic (RTL)', async ({ page }) => {
  test.setTimeout(120_000)
  await login(page, 'owner')
  await setUiPrefs(page, { language: 'ar' })
  const failures: Record<string, string[]> = {}
  for (const path of PAGES) {
    await page.goto(path)
    await settle(page)
    const v = await scan(page)
    if (v.length) failures[path] = v
  }
  expect(failures).toEqual({})
})

test('login page has no violations', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  expect(await scan(page)).toEqual([])
})

test('keyboard: the skip link is the first tab stop and moves focus to the main content', async ({ page }) => {
  await login(page, 'owner')
  await page.goto('/orders')
  await expect(page.getByRole('heading', { name: 'Orders', level: 1 })).toBeVisible()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#main$/)
  await expect(page.locator('#main')).toBeFocused()
})
