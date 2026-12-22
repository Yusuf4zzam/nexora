import { expect, test, type Locator, type Page } from '@playwright/test'
import { login } from './helpers'

/** Presses Tab until `target` has focus (at most `limit` times), so the test proves reachability, not just focusability. */
async function tabTo(page: Page, target: Locator, limit = 14) {
  for (let i = 0; i < limit; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return i
    await page.keyboard.press('Tab')
  }
  throw new Error(`Not reachable with Tab within ${limit} presses`)
}

const focusedName = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim() ?? '')

test.beforeEach(async ({ page }) => {
  await login(page, 'owner')
})

test.describe('clickable table rows are fully keyboard-operable', () => {
  test('orders: link, row menu and status menu are reachable in a logical order', async ({ page }) => {
    await page.goto('/orders')
    const row = page.locator('tbody tr').first()
    const link = row.getByRole('link').first()
    await expect(link).toBeVisible()
    await page.getByRole('button', { name: /Sort by Order/ }).focus()

    await tabTo(page, link)
    const number = (await link.textContent())!.trim()
    await page.keyboard.press('Tab')
    expect(await focusedName(page)).toBe(`Actions for order ${number}`)
    await page.keyboard.press('Tab')
    expect(await focusedName(page)).toBe(`Update status of order ${number}`)
  })

  test('orders: Enter on the row link opens the order exactly once', async ({ page }) => {
    await page.goto('/orders')
    const link = page.locator('tbody tr').first().getByRole('link').first()
    await expect(link).toBeVisible()
    const href = await link.getAttribute('href')
    await link.focus()
    const historyBefore = await page.evaluate(() => history.length)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp(`${href}$`))
    // The link's own click must not also trigger the row handler (that would push a second entry).
    expect(await page.evaluate(() => history.length)).toBe(historyBefore + 1)
  })

  test('orders: the row menu opens with Enter, navigates with arrows, and Escape returns focus to its button', async ({ page }) => {
    await page.goto('/orders')
    const trigger = page.locator('tbody tr').first().getByRole('button', { name: /^Actions for order/ })
    await trigger.focus()
    await page.keyboard.press('Enter')
    const item = page.getByRole('menuitem', { name: 'View details' })
    await expect(item).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(item).toBeHidden()
    await expect(trigger).toBeFocused()

    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/orders\/[^/]+$/)
  })

  test('orders: the status can be changed from the keyboard alone', async ({ page }) => {
    await page.goto('/orders?status=pending')
    const row = page.locator('tbody tr').first()
    const trigger = row.getByRole('button', { name: /^Update status of order/ })
    await expect(trigger).toBeEnabled()
    const number = (await row.getByRole('link').first().textContent())!.trim()
    await trigger.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menuitem', { name: 'Processing' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText(`Order ${number} is now Processing`)).toBeVisible()
  })

  test('orders: cancelling asks for confirmation, and closing it returns focus to the status button', async ({ page }) => {
    await page.goto('/orders?status=pending')
    const trigger = page.locator('tbody tr').first().getByRole('button', { name: /^Update status of order/ })
    await expect(trigger).toBeEnabled()
    await trigger.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menuitem', { name: 'Cancelled' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('alertdialog')).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('products: edit and delete are keyboard-operable, and the delete confirmation traps and restores focus', async ({ page }) => {
    await page.goto('/products')
    const row = page.locator('tbody tr').first()
    const name = (await row.getByRole('link').first().textContent())!.trim()
    const trigger = row.getByRole('button', { name: `Actions for ${name}` })
    await trigger.focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menuitem', { name: 'Delete' }).focus()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toBeVisible()
    // Focus moved into the dialog and stays there when tabbing through it.
    for (let i = 0; i < 4; i++) {
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="alertdialog"]'))).toBe(true)
      await page.keyboard.press('Tab')
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await page.keyboard.press('Enter')
    await page.getByRole('menuitem', { name: 'Edit' }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/products\/[^/]+\/edit$/)
  })

  test('customers: the name link is reachable by keyboard and opens the profile', async ({ page }) => {
    await page.goto('/customers')
    const link = page.locator('tbody tr').first().getByRole('link').first()
    await expect(link).toBeVisible()
    await page.getByRole('button', { name: /Sort by Customer/ }).focus()
    await tabTo(page, link)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/customers\/[^/]+$/)
  })

  test('column sorting works with Enter and Space and is announced through aria-sort', async ({ page }) => {
    await page.goto('/orders')
    const sort = page.getByRole('button', { name: /Sort by Total/ })
    const header = page.getByRole('columnheader', { name: /Total/ })
    await expect(page.locator('tbody tr').first().getByRole('link')).toBeVisible()
    await sort.focus()
    await page.keyboard.press('Enter')
    await expect(header).toHaveAttribute('aria-sort', 'ascending')
    await page.keyboard.press('Space')
    await expect(header).toHaveAttribute('aria-sort', 'descending')
  })

  test('rows never nest interactive elements', async ({ page }) => {
    for (const path of ['/orders', '/products', '/customers']) {
      await page.goto(path)
      await expect(page.locator('tbody tr').first().getByRole('link').first()).toBeVisible()
      const nested = await page.evaluate(() => {
        const interactive = 'a,button,input,select,textarea,[role="button"],[role="link"],[role="menuitem"]'
        return [...document.querySelectorAll('tbody tr')].flatMap((tr) =>
          [...tr.querySelectorAll(interactive)].filter((el) => el.parentElement?.closest(interactive) && tr.contains(el.parentElement.closest(interactive))).map((el) => el.outerHTML.slice(0, 80)),
        )
      })
      expect(nested, `${path} has nested interactive elements`).toEqual([])
    }
  })

  test('the focused row is highlighted', async ({ page }) => {
    await page.goto('/orders')
    const row = page.locator('tbody tr').first()
    const link = row.getByRole('link').first()
    await expect(link).toBeVisible()
    const before = await row.evaluate((el) => getComputedStyle(el).backgroundColor)
    await link.focus()
    await expect.poll(() => row.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(before)
  })
})
