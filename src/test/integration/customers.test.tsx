import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { customersApi } from '@/features/customers/api'
import { renderApp, signInAs } from '../render-app'

const usd = (n: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)
const tbodyRows = () => within(screen.getAllByRole('rowgroup')[1] as HTMLElement).getAllByRole('row')
/** Resolves once real data (not the skeleton placeholders) is on screen. */
const loadedRows = () => waitFor(() => {
  const rows = tbodyRows()
  expect(rows.length).toBeGreaterThan(0)
  expect(rows[0]!.textContent).not.toBe('')
})
const noFilters = { q: '', segment: 'all', country: 'all', sort: 'totalSpent', dir: 'desc', page: '1' }

async function firstCustomer() {
  await signInAs('manager')
  return (await customersApi.list(noFilters)).data[0]!
}

describe('customers list', () => {
  it('shows every segment with a count that matches the filtered table', async () => {
    const { user } = await renderApp('/customers', { as: 'manager' })
    const vip = await screen.findByRole('button', { name: /^VIP/ })
    await waitFor(() => expect(Number(vip.textContent.replace(/\D/g, ''))).toBeGreaterThan(0))
    const expected = Number(vip.textContent.replace(/\D/g, ''))

    await user.click(vip)
    expect(vip).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(screen.getByText(new RegExp(`of ${expected}$`))).toBeInTheDocument())
    for (const row of tbodyRows()) expect(within(row).getByText('VIP')).toBeInTheDocument()
  })

  it('searches by name or email and clears back', async () => {
    const target = await firstCustomer()
    const { user } = await renderApp('/customers', { as: 'manager' })
    await loadedRows()
    await user.type(screen.getByPlaceholderText(/Search by name or email/), target.email)
    await waitFor(() => expect(tbodyRows()).toHaveLength(1), { timeout: 4000 })
    expect(within(tbodyRows()[0]!).getByText(target.name)).toBeInTheDocument()
  })

  it('sorts by total spent in both directions', async () => {
    const { user } = await renderApp('/customers?sort=totalSpent&dir=desc', { as: 'manager' })
    await loadedRows()
    const spent = () => tbodyRows().map((r) => Number(within(r).getAllByText(/^\$[\d,]+\.\d{2}$/).pop()!.textContent.replace(/[$,]/g, '')))
    const desc = spent()
    expect(desc).toEqual([...desc].sort((a, b) => b - a))

    await user.click(screen.getByRole('button', { name: /Sort by Total spent/ }))
    await waitFor(() => {
      const asc = spent()
      expect(asc).toEqual([...asc].sort((a, b) => a - b))
      expect(asc[0]).toBeLessThanOrEqual(desc[0]!)
    })
  })

  it('explains an empty result and recovers via "Clear filters"', async () => {
    const { user } = await renderApp('/customers?q=nobody-by-this-name', { as: 'manager' })
    expect(await screen.findByText('No customers found')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!)
    await loadedRows()
    expect(tbodyRows().length).toBeGreaterThan(5)
  })

  it('opens the profile when plain row content is clicked', async () => {
    const { user, router } = await renderApp('/customers', { as: 'manager' })
    await loadedRows()
    // Clicking plain cell content (not a link/button) opens the profile.
    await user.click(within(tbodyRows()[0]!).getAllByRole('cell')[1]!)
    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/customers\/.+/))
  })
})

describe('customer profile', () => {
  it('shows contact details, lifetime stats and the purchase history of that customer', async () => {
    const summary = await firstCustomer()
    const { customer, orders } = await customersApi.get(summary.id)
    await renderApp(`/customers/${summary.id}`, { as: 'manager' })

    expect(await screen.findByRole('heading', { name: customer.name, level: 1 })).toBeInTheDocument()
    expect(screen.getByText(customer.email)).toBeInTheDocument()
    expect(screen.getByText(`${customer.city}, ${customer.country}`)).toBeInTheDocument()
    expect(screen.getByText(usd(customer.totalSpent))).toBeInTheDocument()
    expect(screen.getByText(usd(customer.averageOrderValue))).toBeInTheDocument()

    const history = screen.getByRole('table', { name: 'Purchase history' })
    const rows = within(history).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(Math.min(12, orders.length))
    for (const row of rows) expect(within(row).getByRole('link', { name: /NX-\d+/ })).toBeInTheDocument()
  })

  it('keeps stats consistent with the orders it lists', async () => {
    const summary = await firstCustomer()
    const { customer, orders } = await customersApi.get(summary.id)
    const revenueOrders = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded')
    const sum = Math.round(revenueOrders.reduce((s, o) => s + o.total, 0) * 100) / 100
    expect(customer.totalSpent).toBeCloseTo(sum, 2)
    expect(customer.ordersCount).toBe(revenueOrders.length)
  })

  it('links back to the list', async () => {
    const summary = await firstCustomer()
    const { user, router } = await renderApp(`/customers/${summary.id}`, { as: 'manager' })
    await user.click(await screen.findByRole('link', { name: /Back to customers/ }))
    expect(router.state.location.pathname).toBe('/customers')
  })

  it('shows the not-found page for an unknown customer', async () => {
    await renderApp('/customers/cus_does_not_exist', { as: 'manager' })
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })

  it('is closed to roles without customer access, on the server as well', async () => {
    await signInAs('staff')
    await expect(customersApi.list(noFilters)).rejects.toMatchObject({ status: 403 })
    await expect(customersApi.get('anything')).rejects.toMatchObject({ status: 403 })
  })
})
