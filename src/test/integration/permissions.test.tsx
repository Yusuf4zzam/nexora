import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { api, isApiError } from '@/lib/api-client'
import { signInAs, renderApp } from '../render-app'
import { useAuthStore } from '@/stores/auth-store'

const FORBIDDEN = "You don't have access to this page"

describe('route protection (client)', () => {
  it('shows the forbidden page to staff on admin-only routes', async () => {
    for (const path of ['/analytics', '/team', '/customers', '/settings/general']) {
      const { unmount } = await renderApp(path, { as: 'staff' })
      expect(await screen.findByRole('heading', { name: FORBIDDEN }), path).toBeInTheDocument()
      unmount()
      useAuthStore.getState().clear()
    }
  })

  it('gives managers a read-only team page and no access to settings', async () => {
    const team = await renderApp('/team', { as: 'manager' })
    expect(await screen.findByText(/only owners and admins can change it/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Invite member/ })).not.toBeInTheDocument()
    team.unmount()
    useAuthStore.getState().clear()

    const settings = await renderApp('/settings/general', { as: 'manager' })
    expect(await screen.findByRole('heading', { name: FORBIDDEN })).toBeInTheDocument()
    settings.unmount()
    useAuthStore.getState().clear()

    const analytics = await renderApp('/analytics', { as: 'manager' })
    expect(await screen.findByRole('heading', { name: /Analytics/, level: 1 })).toBeInTheDocument()
    analytics.unmount()
  })

  it('lets admins manage the team', async () => {
    await renderApp('/team', { as: 'admin' })
    expect(await screen.findByRole('heading', { name: /Team/, level: 1 })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Invite member/ })).toBeInTheDocument()
  })

  it('hides navigation entries a role cannot use', async () => {
    await renderApp('/', { as: 'staff' })
    const nav = await screen.findByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).getByRole('link', { name: 'Orders' })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Team' })).not.toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Customers' })).not.toBeInTheDocument()
  })

  it('hides write actions from read-only roles', async () => {
    await renderApp('/products', { as: 'staff' })
    expect(await screen.findByRole('heading', { name: 'Products', level: 1 })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Add product/ })).not.toBeInTheDocument()
  })

  it('shows write actions to roles that have them', async () => {
    await renderApp('/products', { as: 'manager' })
    expect(await screen.findByRole('link', { name: /Add product/ })).toBeInTheDocument()
  })
})

async function status(fn: () => Promise<unknown>): Promise<number> {
  try {
    await fn()
    return 200
  } catch (err) {
    if (isApiError(err)) return err.status
    throw err
  }
}

describe('server-side enforcement (bypassing the UI)', () => {
  it('rejects unauthenticated API calls with 401', async () => {
    expect(await status(() => api.get('/api/orders'))).toBe(401)
    expect(await status(() => api.get('/api/team'))).toBe(401)
  })

  it('rejects staff from restricted endpoints with 403', async () => {
    await signInAs('staff')
    expect(await status(() => api.get('/api/team'))).toBe(403)
    expect(await status(() => api.get('/api/customers'))).toBe(403)
    expect(await status(() => api.get('/api/analytics?preset=30d'))).toBe(403)
    expect(await status(() => api.post('/api/products', {}))).toBe(403)
    expect(await status(() => api.delete('/api/products/p_anything'))).toBe(403)
  })

  it('lets staff use what their role allows', async () => {
    await signInAs('staff')
    expect(await status(() => api.get('/api/orders'))).toBe(200)
    expect(await status(() => api.get('/api/products'))).toBe(200)
  })

  it('stops managers from deleting products or inviting members', async () => {
    await signInAs('manager')
    expect(await status(() => api.delete('/api/products/p_anything'))).toBe(403)
    expect(await status(() => api.post('/api/team/invite', { name: 'X Y', email: 'x@y.co', role: 'staff' }))).toBe(403)
  })

  it('prevents an admin from promoting someone to owner', async () => {
    await signInAs('admin')
    const members = await api.get<{ data: { id: string; role: string }[] }>('/api/team')
    const target = members.data.find((m) => m.role === 'staff')!
    expect(await status(() => api.patch(`/api/team/${target.id}`, { role: 'owner' }))).toBe(403)
  })
})
