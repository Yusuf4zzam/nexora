import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { productsApi } from '@/features/products/api'
import { renderApp, signInAs } from '../render-app'

const field = (id: string) => document.getElementById(id) as HTMLInputElement

describe('products list', () => {
  it('lists products and filters by search', async () => {
    const { user } = await renderApp('/products', { as: 'manager' })
    const tbody = () => within(screen.getAllByRole('rowgroup')[1] as HTMLElement)
    await waitFor(() => expect(tbody().getAllByRole('link').length).toBeGreaterThan(5))
    const firstName = tbody().getAllByRole('link')[0]!.textContent
    await user.type(screen.getByPlaceholderText(/Search by name or SKU/), firstName)
    await waitFor(() => {
      const rows = within(screen.getAllByRole('rowgroup')[1] as HTMLElement).getAllByRole('row')
      expect(rows.length).toBeGreaterThanOrEqual(1)
      expect(rows.length).toBeLessThan(10)
    }, { timeout: 4000 })
  })

  it('shows a filtered empty state', async () => {
    await renderApp('/products?q=qqqq-nothing', { as: 'manager' })
    expect(await screen.findByText('No products match your filters')).toBeInTheDocument()
  })
})

describe('create product', () => {
  it('validates required fields before sending anything', async () => {
    const { user, router } = await renderApp('/products/new', { as: 'manager' })
    await user.click(await screen.findByRole('button', { name: 'Create product' }))
    expect(await screen.findByText('Enter at least 2 characters.')).toBeInTheDocument()
    expect(screen.getAllByText('Price must be greater than zero.').length).toBeGreaterThan(0)
    expect(screen.getByText('This field is required.')).toBeInTheDocument() // variant SKU
    expect(router.state.location.pathname).toBe('/products/new')
    expect(screen.getByLabelText(/Product name/)).toHaveAttribute('aria-invalid', 'true')
  })

  it('rejects a compare-at price that is not above the price', async () => {
    const { user } = await renderApp('/products/new', { as: 'manager' })
    await screen.findByRole('button', { name: 'Create product' })
    await user.type(field('price'), '20')
    await user.type(screen.getByLabelText(/Compare-at price/), '10')
    await user.click(screen.getByRole('button', { name: 'Create product' }))
    expect(await screen.findByText('Compare-at price must be higher than the price.')).toBeInTheDocument()
  })

  it('creates a product and opens its detail page', async () => {
    const { user, router } = await renderApp('/products/new', { as: 'manager' })
    await screen.findByRole('button', { name: 'Create product' })
    await user.type(screen.getByLabelText(/Product name/), 'Test Linen Jacket')
    await user.type(field('price'), '149.5')
    await user.type(screen.getByLabelText(/Cost per item/), '60')
    await user.clear(field('variant-0-name'))
    await user.type(field('variant-0-name'), 'Navy / M')
    await user.type(field('variant-0-sku'), 'TLJ-NAVY-M')
    await user.clear(field('variant-0-price'))
    await user.type(field('variant-0-price'), '149.5')
    await user.clear(field('variant-0-stock'))
    await user.type(field('variant-0-stock'), '12')
    await user.click(screen.getByRole('button', { name: 'Create product' }))

    await waitFor(() => expect(router.state.location.pathname).toMatch(/^\/products\/[^/]+$/), { timeout: 5000 })
    expect(await screen.findByRole('heading', { name: 'Test Linen Jacket' })).toBeInTheDocument()

    const created = (await productsApi.list({ q: 'Test Linen Jacket', page: '1', sort: 'name', dir: 'asc', category: 'all', status: 'all', stock: 'all' })).data[0]!
    expect(created.stock).toBe(12)
    expect(created.price).toBe(149.5)
  })

  it('surfaces a duplicate SKU returned by the server on the field itself', async () => {
    await signInAs('manager')
    const existing = (await productsApi.list({ q: '', page: '1', sort: 'name', dir: 'asc', category: 'all', status: 'all', stock: 'all' })).data[0]!
    const { user } = await renderApp('/products/new', { as: 'manager' })
    await screen.findByRole('button', { name: 'Create product' })
    await user.type(screen.getByLabelText(/Product name/), 'Clone Attempt')
    await user.type(field('price'), '10')
    await user.type(field('variant-0-sku'), existing.variants[0]!.sku)
    await user.clear(field('variant-0-price'))
    await user.type(field('variant-0-price'), '10')
    await user.click(screen.getByRole('button', { name: 'Create product' }))
    expect(await screen.findByText('This SKU already belongs to another product.')).toBeInTheDocument()
  })
})

describe('edit and delete product', () => {
  it('edits a product name', async () => {
    await signInAs('manager')
    const p = (await productsApi.list({ q: '', page: '1', sort: 'name', dir: 'asc', category: 'all', status: 'all', stock: 'all' })).data[0]!
    const { user } = await renderApp(`/products/${p.id}/edit`, { as: 'manager' })
    const name = await screen.findByLabelText(/Product name/)
    await waitFor(() => expect(name).toHaveValue(p.name))
    await user.clear(name)
    await user.type(name, 'Renamed Item')
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByText(/“Renamed Item” was updated/)).toBeInTheDocument()
    expect((await productsApi.get(p.id)).name).toBe('Renamed Item')
  })

  it('requires confirmation to delete and removes the product', async () => {
    await signInAs('admin')
    const p = (await productsApi.list({ q: '', page: '1', sort: 'name', dir: 'asc', category: 'all', status: 'all', stock: 'all' })).data[0]!
    const { user } = await renderApp('/products?sort=name&dir=asc', { as: 'admin' })
    await user.click(await screen.findByRole('button', { name: `Actions for ${p.name}` }))
    await user.click(await screen.findByRole('menuitem', { name: /Delete/ }))

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(`Delete “${p.name}”?`)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await productsApi.get(p.id)).toMatchObject({ id: p.id }) // still there

    await user.click(screen.getByRole('button', { name: `Actions for ${p.name}` }))
    await user.click(await screen.findByRole('menuitem', { name: /Delete/ }))
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete product' }))
    expect(await screen.findByText('Product deleted')).toBeInTheDocument()
    await expect(productsApi.get(p.id)).rejects.toMatchObject({ status: 404 })
  })

  it('does not offer delete to managers', async () => {
    const { user } = await renderApp('/products', { as: 'manager' })
    const trigger = (await screen.findAllByRole('button', { name: /^Actions for / }))[0]!
    await user.click(trigger)
    expect(await screen.findByRole('menuitem', { name: /Edit/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Delete/ })).not.toBeInTheDocument()
  })
})
