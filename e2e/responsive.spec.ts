import { expect, test, type Page } from '@playwright/test'
import { login, setUiPrefs } from './helpers'

/** Pages whose layout once pushed the viewport wider than a phone (grid columns sized by their content). */
const PAGES = ['/', '/orders', '/products', '/inventory', '/customers', '/analytics', '/team', '/notifications', '/settings/general', '/settings/profile', '/products/new']

async function hasHorizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

for (const language of ['en', 'ar'] as const) {
  test.describe(`phone layout (${language})`, () => {
    test.use({ viewport: { width: 375, height: 812 } })

    test('no page scrolls sideways', async ({ page }) => {
      // Visits eleven pages in one test, which is slower than the default 30s budget on a loaded machine.
      test.setTimeout(90_000)
      await login(page, 'owner')
      await setUiPrefs(page, { language })
      for (const path of PAGES) {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
        await page.waitForLoadState('networkidle')
        expect(await hasHorizontalOverflow(page), `${path} overflows the 375px viewport`).toBeLessThanOrEqual(0)
      }
    })

    test('detail pages (product, customer, order) fit the viewport', async ({ page }) => {
      await login(page, 'owner')
      await setUiPrefs(page, { language })
      for (const [list, pattern] of [['/products', /\/products\/[^/]+$/], ['/customers', /\/customers\/[^/]+$/], ['/orders', /\/orders\/[^/]+$/]] as const) {
        await page.goto(list)
        const link = page.locator('tbody a[href]').first()
        await expect(link).toBeVisible()
        await link.click()
        await expect(page).toHaveURL(pattern)
        await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
        await page.waitForLoadState('networkidle')
        expect(await hasHorizontalOverflow(page), `${page.url()} overflows`).toBeLessThanOrEqual(0)
      }
    })
  })
}

test('the product gallery keeps a square main image and does not overlap the description', async ({ page }) => {
  await login(page, 'owner')
  await page.goto('/products')
  await page.locator('tbody a[href]').first().click()
  const image = page.getByRole('img', { name: /./ }).first()
  await expect(image).toBeVisible()
  const box = (await image.boundingBox())!
  expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1)
  const description = await page.getByRole('heading', { name: 'Description' }).boundingBox()
  const thumbs = page.getByRole('button', { name: /Show image/ })
  if ((await thumbs.count()) > 0 && description) {
    const last = (await thumbs.last().boundingBox())!
    // Whatever sits beside the gallery must not be drawn over it.
    expect(last.y + last.height <= description.y || last.x + last.width <= description.x || description.x + 1 >= last.x + last.width).toBe(true)
  }
})
