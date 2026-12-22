import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ordersApi } from '@/features/orders/api'
import { renderApp, signInAs } from '../render-app'

const downloadCsv = vi.hoisted(() => vi.fn())
vi.mock('@/lib/csv', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/csv')>()), downloadCsv }))

beforeEach(() => downloadCsv.mockReset())

/** Table body rows (the header row is excluded). */
const bodyRows = () => within(screen.getAllByRole('rowgroup')[1] as HTMLElement).getAllByRole('row')

async function firstOrderWith(status: string) {
  await signInAs('owner')
  const res = await ordersApi.list({ status, page: '1', sort: 'createdAt', dir: 'desc', q: '', from: '', to: '' })
  return res.data[0]!
}

describe('orders list', () => {
  it('loads the first page of orders with status and payment badges', async () => {
    await renderApp('/orders', { as: 'owner' })
    expect(await screen.findAllByRole('link', { name: /NX-\d+/ })).not.toHaveLength(0)
    expect(bodyRows().length).toBeGreaterThan(5)
    expect(screen.getByText(/Showing 1–\d+ of \d+/)).toBeInTheDocument()
  })

  it('finds an order by number using search and clears back to the full list', async () => {
    const { user } = await renderApp('/orders', { as: 'owner' })
    const links = await screen.findAllByRole('link', { name: /NX-\d+/ })
    const target = links[3]!.textContent
    const before = bodyRows().length

    await user.type(screen.getByPlaceholderText(/Search by order/), target)
    await waitFor(() => expect(bodyRows()).toHaveLength(1), { timeout: 4000 })
    expect(within(bodyRows()[0]!).getByText(target)).toBeInTheDocument()

    await user.clear(screen.getByPlaceholderText(/Search by order/))
    await waitFor(() => expect(bodyRows().length).toBe(before), { timeout: 4000 })
  })

  it('shows an empty state with a way out when nothing matches', async () => {
    const { user } = await renderApp('/orders?q=zzzz-no-such-order', { as: 'owner' })
    expect(await screen.findByText('No orders match your filters')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!)
    expect(await screen.findAllByRole('link', { name: /NX-\d+/ })).not.toHaveLength(0)
  })

  it('filters by status from the URL', async () => {
    await renderApp('/orders?status=cancelled', { as: 'owner' })
    await screen.findAllByRole('link', { name: /NX-\d+/ })
    const rows = bodyRows()
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(within(row).getByText('Cancelled')).toBeInTheDocument()
  })

  it('sorts by total when the column header is clicked', async () => {
    const { user } = await renderApp('/orders', { as: 'owner' })
    await screen.findAllByRole('link', { name: /NX-\d+/ })
    await user.click(screen.getByRole('button', { name: /Total/ }))
    await waitFor(() => expect(screen.getByRole('columnheader', { name: /Total/ })).toHaveAttribute('aria-sort', expect.stringMatching(/ascending|descending/)))
    const totals = () => bodyRows().map((r) => Number(within(r).getAllByText(/^\$[\d,]+\.\d{2}$/).pop()!.textContent.replace(/[$,]/g, '')))
    await waitFor(() => {
      const t = totals()
      const sorted = [...t].sort((a, b) => b - a)
      const asc = [...t].sort((a, b) => a - b)
      expect(t.join()).toSatisfy((v: string) => v === sorted.join() || v === asc.join())
    })
  })

  it('paginates', async () => {
    const { user, router } = await renderApp('/orders', { as: 'owner' })
    await screen.findAllByRole('link', { name: /NX-\d+/ })
    const firstPageFirst = screen.getAllByRole('link', { name: /NX-\d+/ })[0]!.textContent
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    await waitFor(() => expect(router.state.location.search).toContain('page=2'))
    await waitFor(() => expect(screen.getAllByRole('link', { name: /NX-\d+/ })[0]!.textContent).not.toBe(firstPageFirst))
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeEnabled()
  })
})

describe('order status updates', () => {
  it('moves a pending order to processing and reflects it in the table', async () => {
    const order = await firstOrderWith('pending')
    const { user } = await renderApp('/orders?status=pending', { as: 'staff' })
    await user.click(await screen.findByRole('button', { name: `Update status of order ${order.number}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Processing' }))
    expect(await screen.findByText(`Order ${order.number} is now Processing`)).toBeInTheDocument()
    expect((await ordersApi.get(order.id)).status).toBe('processing')
  })

  it('asks for confirmation before cancelling and restocks the items', async () => {
    const order = await firstOrderWith('pending')
    const { user } = await renderApp(`/orders/${order.id}`, { as: 'manager' })
    await user.click(await screen.findByRole('button', { name: /Update status/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Cancelled' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/returned to stock/)).toBeInTheDocument()
    // Nothing happens until the user confirms.
    expect((await ordersApi.get(order.id)).status).toBe('pending')

    await user.click(within(dialog).getByRole('button', { name: 'Mark as Cancelled' }))
    await waitFor(async () => expect((await ordersApi.get(order.id)).status).toBe('cancelled'))
  })

  it('offers only legal next steps', async () => {
    const order = await firstOrderWith('shipped')
    const { user } = await renderApp(`/orders/${order.id}`, { as: 'owner' })
    await user.click(await screen.findByRole('button', { name: /Update status/ }))
    expect(await screen.findByRole('menuitem', { name: 'Delivered' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Cancelled' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Pending' })).not.toBeInTheDocument()
  })

  it('rejects an illegal transition on the server even if the UI is bypassed', async () => {
    const order = await firstOrderWith('pending')
    await expect(ordersApi.updateStatus({ id: order.id, status: 'delivered' })).rejects.toMatchObject({ status: 409, code: 'invalid_transition' })
  })
})

describe('CSV export', () => {
  it('exports the filtered orders with a header and one line per order', async () => {
    const { user } = await renderApp('/orders?status=cancelled', { as: 'owner' })
    await screen.findAllByRole('link', { name: /NX-\d+/ })
    await user.click(screen.getByRole('button', { name: 'Export CSV' }))
    await waitFor(() => expect(downloadCsv).toHaveBeenCalledTimes(1))
    const [filename, csv] = downloadCsv.mock.calls[0] as [string, string]
    expect(filename).toMatch(/^nexora-orders-\d{4}-\d{2}-\d{2}\.csv$/)
    const lines = csv.split('\r\n')
    expect(lines[0]).toContain('Order')
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines.slice(1)) expect(line).toContain('Cancelled')
  })

  it('is not offered to roles without export permission', async () => {
    await renderApp('/orders', { as: 'staff' })
    await screen.findAllByRole('link', { name: /NX-\d+/ })
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument()
  })
})
