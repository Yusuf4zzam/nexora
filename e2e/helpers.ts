import { expect, type Page } from '@playwright/test'

export const PASSWORD = 'Nexora123!'
export type DemoRole = 'owner' | 'admin' | 'manager' | 'staff'

/** Signs in through the real login form. */
export async function login(page: Page, role: DemoRole = 'owner') {
  await page.goto('/login')
  await page.getByLabel('Email').fill(`${role}@nexora.demo`)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
  await expect(page).not.toHaveURL(/\/login/)
}

export const nav = (page: Page) => page.getByRole('navigation', { name: 'Primary navigation' })

/** Merges values into the persisted UI preferences (theme, language) of the current page. */
export async function setUiPrefs(page: Page, patch: { theme?: 'light' | 'dark' | 'system'; language?: 'en' | 'ar' }) {
  await page.evaluate((values) => {
    const raw = JSON.parse(localStorage.getItem('nexora:ui') ?? '{"state":{},"version":1}') as { state: Record<string, unknown> }
    Object.assign(raw.state, values)
    localStorage.setItem('nexora:ui', JSON.stringify(raw))
  }, patch)
}

/** The bearer token of the signed-in session, for calling the API directly. */
export async function authToken(page: Page): Promise<string> {
  return page.evaluate(() => (JSON.parse(localStorage.getItem('nexora:auth') ?? '{}') as { state: { token: string } }).state.token)
}
