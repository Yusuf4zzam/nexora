import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { inventoryApi } from '@/features/inventory/api'
import { useUiStore } from '@/stores/ui-store'
import { useAuthStore } from '@/stores/auth-store'
import { renderApp, signInAs } from '../render-app'

const noFilters = { q: '', status: 'all', category: 'all', sort: 'stock', dir: 'asc', page: '1' }

describe('inventory', () => {
  it('shows the summary cards and stock rows', async () => {
    await renderApp('/inventory', { as: 'manager' })
    expect(await screen.findByText('Units on hand')).toBeInTheDocument()
    expect(screen.getByText('Inventory value')).toBeInTheDocument()
    expect((await screen.findAllByRole('button', { name: /^Adjust stock for / })).length).toBeGreaterThan(0)
  })

  it('previews the new level and records an adjustment in the history', async () => {
    await signInAs('manager')
    const row = (await inventoryApi.levels({ ...noFilters, dir: 'desc' })).data.find((r) => r.stock > 5)!
    const { user } = await renderApp('/inventory?q=' + encodeURIComponent(row.sku), { as: 'manager' })

    await user.click(await screen.findByRole('button', { name: new RegExp(`^Adjust stock for`) }))
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Quantity'))
    await user.type(within(dialog).getByLabelText('Quantity'), '5')
    await user.click(within(dialog).getByRole('radio', { name: 'Remove' }))
    expect(within(dialog).getByText(String(row.stock - 5))).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Update stock' }))
    expect(await screen.findByText('Stock updated')).toBeInTheDocument()

    const updated = (await inventoryApi.levels({ ...noFilters, q: row.sku })).data.find((r) => r.variantId === row.variantId)!
    expect(updated.stock).toBe(row.stock - 5)
    const history = await inventoryApi.movements({ q: row.sku, type: 'all', page: '1' })
    expect(history.data[0]).toMatchObject({ type: 'adjustment', quantity: -5 })
  })

  it('validates the quantity', async () => {
    await signInAs('manager')
    const row = (await inventoryApi.levels(noFilters)).data[0]!
    const { user } = await renderApp('/inventory?q=' + encodeURIComponent(row.sku), { as: 'manager' })
    await user.click(await screen.findByRole('button', { name: /^Adjust stock for / }))
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Quantity'))
    await user.type(within(dialog).getByLabelText('Quantity'), '0')
    await user.click(within(dialog).getByRole('button', { name: 'Update stock' }))
    expect(await within(dialog).findByText('Enter a quantity of at least 1.')).toBeInTheDocument()
  })

  it('refuses to remove more than is in stock (server rule)', async () => {
    await signInAs('manager')
    const row = (await inventoryApi.levels(noFilters)).data[0]!
    await expect(
      inventoryApi.adjust({ variantId: row.variantId, mode: 'remove', quantity: row.stock + 1, reason: 'damaged', note: '' }),
    ).rejects.toMatchObject({ status: 422, code: 'validation_error' })
  })

  it('does not show adjust buttons to staff', async () => {
    await renderApp('/inventory', { as: 'staff' })
    expect(await screen.findByText('Units on hand')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Adjust stock for / })).not.toBeInTheDocument()
  })
})

describe('team management', () => {
  it('validates the invite form', async () => {
    const { user } = await renderApp('/team', { as: 'admin' })
    await user.click(await screen.findByRole('button', { name: /Invite member/ }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Email/), 'bad-email')
    await user.click(within(dialog).getByRole('button', { name: /^Send invitation/ }))
    expect(await within(dialog).findByText('Enter at least 2 characters.')).toBeInTheDocument()
    expect(within(dialog).getByText('Enter a valid email address.')).toBeInTheDocument()
  })

  it('invites a teammate who then appears in the list as invited', async () => {
    const { user } = await renderApp('/team', { as: 'admin' })
    await user.click(await screen.findByRole('button', { name: /Invite member/ }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Full name/), 'Nadia Farouk')
    await user.type(within(dialog).getByLabelText(/Email/), 'nadia.farouk@nexora.demo')
    await user.click(within(dialog).getByRole('button', { name: /^Send invitation/ }))
    expect(await screen.findByText('Invitation sent to Nadia Farouk')).toBeInTheDocument()
    expect(await screen.findByText('Nadia Farouk')).toBeInTheDocument()
  })

  it('does not let an admin pick the owner role', async () => {
    const { user } = await renderApp('/team', { as: 'admin' })
    await user.click(await screen.findByRole('button', { name: /Invite member/ }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('combobox'))
    const options = await screen.findAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual(['Manager', 'Staff'])
  })

  it('rejects a duplicate email', async () => {
    const { user } = await renderApp('/team', { as: 'admin' })
    await user.click(await screen.findByRole('button', { name: /Invite member/ }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Full name/), 'Another Owner')
    await user.type(within(dialog).getByLabelText(/Email/), 'owner@nexora.demo')
    await user.click(within(dialog).getByRole('button', { name: /^Send invitation/ }))
    expect(await within(dialog).findByText('A team member with this email already exists.')).toBeInTheDocument()
  })
})

describe('settings forms', () => {
  it('validates and saves the profile', async () => {
    const { user } = await renderApp('/settings/profile', { as: 'manager' })
    const name = await screen.findByLabelText(/Full name/)
    await waitFor(() => expect(name).not.toHaveValue(''))
    await user.clear(name)
    await user.type(name, 'A')
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByText('Enter at least 2 characters.')).toBeInTheDocument()

    await user.clear(name)
    await user.type(name, 'Mona Hassan')
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByText('Profile updated')).toBeInTheDocument()
    expect(useAuthStore.getState().user?.name).toBe('Mona Hassan')
  })

  it('enforces password rules and the current password', async () => {
    const { user } = await renderApp('/settings/profile', { as: 'manager' })
    await user.type(await screen.findByLabelText(/^Current password/), 'Nexora123!')
    await user.type(screen.getByLabelText(/^New password/), 'short')
    await user.type(screen.getByLabelText(/^Confirm new password/), 'different')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByText("Passwords don't match.")).toBeInTheDocument()
  })

  it('rejects a wrong current password from the server', async () => {
    const { user } = await renderApp('/settings/profile', { as: 'manager' })
    await user.type(await screen.findByLabelText(/^Current password/), 'WrongPass1')
    await user.type(screen.getByLabelText(/^New password/), 'BrandNew123')
    await user.type(screen.getByLabelText(/^Confirm new password/), 'BrandNew123')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    expect(await screen.findByText('Your current password is incorrect.')).toBeInTheDocument()
  })

  it('saves general store settings for owners and validates the email', async () => {
    const { user } = await renderApp('/settings/general', { as: 'owner' })
    const email = await screen.findByLabelText(/Support email/)
    await waitFor(() => expect(email).not.toHaveValue(''))
    await user.clear(email)
    await user.type(email, 'nope')
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
    await user.clear(email)
    await user.type(email, 'help@nexora.demo')
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByText('Store settings saved')).toBeInTheDocument()
  })
})

describe('preferences and navigation', () => {
  it('switches to Arabic: translated UI, rtl direction, and back', async () => {
    const { user } = await renderApp('/', { as: 'owner' })
    await screen.findByRole('heading', { name: 'Dashboard', level: 1 })
    await user.click(screen.getByRole('button', { name: 'Language & region' }))
    await user.click(await screen.findByRole('menuitem', { name: 'العربية' }))

    expect(await screen.findByRole('heading', { name: 'لوحة التحكم', level: 1 })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('ar')
    expect(useUiStore.getState().language).toBe('ar')

    await user.click(screen.getByRole('button', { name: 'اللغة والمنطقة' }))
    await user.click(await screen.findByRole('menuitem', { name: 'English' }))
    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument()
    expect(document.documentElement.dir).toBe('ltr')
  })

  it('persists the theme choice and applies the dark class', async () => {
    const { user } = await renderApp('/', { as: 'owner' })
    await user.click(await screen.findByRole('button', { name: 'Theme' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Dark' }))
    await waitFor(() => expect(document.documentElement).toHaveClass('dark'))
    const saved = JSON.parse(localStorage.getItem('nexora:ui') ?? '{}') as { state?: { theme?: string } }
    expect(saved.state?.theme).toBe('dark')
  })

  it('navigates between pages from the sidebar and highlights the current one', async () => {
    const { user, router } = await renderApp('/', { as: 'owner' })
    const nav = await screen.findByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('link', { name: 'Customers' }))
    expect(await screen.findByRole('heading', { name: 'Customers', level: 1 })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/customers')
    expect(within(nav).getByRole('link', { name: 'Customers' })).toHaveAttribute('aria-current', 'page')
    await user.click(within(nav).getByRole('link', { name: 'Inventory' }))
    expect(await screen.findByRole('heading', { name: 'Inventory', level: 1 })).toBeInTheDocument()
  })

  it('shows a not-found page for unknown routes', async () => {
    await renderApp('/definitely/not/here', { as: 'owner' })
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('shows an inline error with retry when the API fails, then recovers', async () => {
    const { user } = await renderApp('/settings/general', { as: 'owner' })
    await screen.findByLabelText(/Support email/)
    // Turn on the demo "force errors" flag directly in the mock DB.
    const { getDb, commit } = await import('@/mocks/db')
    const db = getDb()
    db.flags.forceErrors = true
    commit()
    const { router } = await renderApp('/orders', { as: 'owner' })
    expect((await screen.findAllByText(/Simulated server failure/)).length).toBeGreaterThan(0)
    db.flags.forceErrors = false
    commit()
    await user.click(await screen.findByRole('button', { name: /Try again|Retry/ }))
    expect(await screen.findAllByRole('link', { name: /NX-\d+/ })).not.toHaveLength(0)
    expect(router.state.location.pathname).toBe('/orders')
  })
})
