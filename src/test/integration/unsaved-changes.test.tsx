import { screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { productsApi } from '@/features/products/api'
import { renderApp, signInAs } from '../render-app'

const firstProduct = async () => {
  await signInAs('manager')
  return (await productsApi.list({ q: '', page: '1', sort: 'name', dir: 'asc', category: 'all', status: 'all', stock: 'all' })).data[0]!
}

const dialog = () => screen.findByRole('alertdialog', { name: 'Discard unsaved changes?' })

describe('unsaved changes protection', () => {
  it('does not interrupt navigation when nothing was edited', async () => {
    const { user, router } = await renderApp('/settings/profile', { as: 'manager' })
    await screen.findByLabelText(/Full name/)
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/orders'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('asks before leaving a dirty profile form, and "Cancel" keeps the edits', async () => {
    const { user, router } = await renderApp('/settings/profile', { as: 'manager' })
    const name = await screen.findByLabelText(/Full name/)
    const original = (name as HTMLInputElement).value
    await user.type(name, ' Jr')

    await user.click(screen.getByRole('link', { name: 'Orders' }))
    const confirm = await dialog()
    expect(router.state.location.pathname).toBe('/settings/profile')

    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/settings/profile')
    expect(screen.getByLabelText(/Full name/)).toHaveValue(`${original} Jr`)
  })

  it('"Discard changes" leaves the page', async () => {
    const { user, router } = await renderApp('/settings/profile', { as: 'manager' })
    await user.type(await screen.findByLabelText(/Full name/), ' Jr')
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    await user.click(within(await dialog()).getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/orders'))
  })

  it('does not prompt after the profile was saved', async () => {
    const { user, router } = await renderApp('/settings/profile', { as: 'manager' })
    await user.type(await screen.findByLabelText(/Full name/), ' Jr')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByText('Profile updated')).toBeInTheDocument()
    // A saved form is clean again, so Save is disabled until the next edit.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled())

    await user.click(screen.getByRole('link', { name: 'Orders' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/orders'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('protects the store settings form', async () => {
    const { user, router } = await renderApp('/settings', { as: 'admin' })
    const store = await screen.findByLabelText(/Store name/)
    await user.type(store, ' 2')
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    await dialog()
    expect(router.state.location.pathname).toBe('/settings/general')
  })

  it('protects the product editor, including the Cancel link', async () => {
    const p = await firstProduct()
    const { user, router } = await renderApp(`/products/${p.id}/edit`, { as: 'manager' })
    const name = await screen.findByLabelText(/Product name/)
    await waitFor(() => expect(name).toHaveValue(p.name))
    await user.type(name, ' edited')

    await user.click(screen.getByRole('link', { name: 'Cancel' }))
    await user.click(within(await dialog()).getByRole('button', { name: 'Cancel' }))
    expect(router.state.location.pathname).toBe(`/products/${p.id}/edit`)

    await user.click(screen.getByRole('link', { name: 'Cancel' }))
    await user.click(within(await dialog()).getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(router.state.location.pathname).not.toContain('/edit'))
    expect((await productsApi.get(p.id)).name).toBe(p.name)
  })

  it('does not prompt when a product is saved (the redirect after saving is not "leaving")', async () => {
    const p = await firstProduct()
    const { user, router } = await renderApp(`/products/${p.id}/edit`, { as: 'manager' })
    const name = await screen.findByLabelText(/Product name/)
    await waitFor(() => expect(name).toHaveValue(p.name))
    await user.type(name, ' v2')
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe(`/products/${p.id}`))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('keeps protecting the form if saving fails on the server', async () => {
    const p = await firstProduct()
    const other = (await productsApi.list({ q: '', page: '1', sort: 'name', dir: 'asc', category: 'all', status: 'all', stock: 'all' })).data[1]!
    const { user, router } = await renderApp(`/products/${p.id}/edit`, { as: 'manager' })
    await screen.findByLabelText(/Product name/)
    const sku = document.getElementById('variant-0-sku') as HTMLInputElement
    await waitFor(() => expect(sku).toHaveValue(p.variants[0]!.sku))
    await user.clear(sku)
    await user.type(sku, other.variants[0]!.sku)
    await user.click(screen.getByRole('button', { name: /Save changes/ }))
    expect(await screen.findByText('This SKU already belongs to another product.')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Cancel' }))
    await dialog()
    expect(router.state.location.pathname).toBe(`/products/${p.id}/edit`)
  })

  it('warns the browser about reload/close only while the form is dirty', async () => {
    const { user } = await renderApp('/settings/profile', { as: 'manager' })
    const name = await screen.findByLabelText(/Full name/)
    const fire = () => {
      const event = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(fire()).toBe(false)
    await user.type(name, 'x')
    expect(fire()).toBe(true)
  })
})
