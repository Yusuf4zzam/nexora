import { expect, test } from '@playwright/test'
import { PASSWORD, login, nav } from './helpers'

test.describe('authentication', () => {
  test('redirects signed-out visitors to login and returns them after signing in', async ({ page }) => {
    await page.goto('/orders')
    await expect(page).toHaveURL(/\/login/)
    await page.getByLabel('Email').fill('manager@nexora.demo')
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/orders$/)
    await expect(page.getByRole('heading', { name: 'Orders', level: 1 })).toBeVisible()
  })

  test('shows an error for wrong credentials', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('owner@nexora.demo')
    await page.getByLabel('Password', { exact: true }).fill('nope-nope')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText('Incorrect email or password')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })

  test('validates the form before submitting', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText('This field is required.')).toHaveCount(2)
  })

  test('keeps the session across a reload and signs out cleanly', async ({ page }) => {
    await login(page, 'owner')
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible()

    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/login/)
    await page.goto('/orders')
    await expect(page).toHaveURL(/\/login/)
  })

  test('demo account shortcut fills the form', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: /Staff/ }).click()
    await expect(page.getByLabel('Email')).toHaveValue('staff@nexora.demo')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(nav(page).getByRole('link', { name: 'Orders' })).toBeVisible()
  })
})
