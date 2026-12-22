import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/mocks/server'
import { renderApp } from '../render-app'

describe('dashboard', () => {
  it('shows KPIs, charts and activity once loaded', async () => {
    await renderApp('/', { as: 'owner' })
    expect(await screen.findByRole('heading', { name: 'Total revenue' })).toBeInTheDocument()
    expect((await screen.findAllByRole('img', { name: /revenue/i })).length).toBeGreaterThan(0)
  })

  it('recovers from a failed load when "Try again" is pressed (same mounted page)', async () => {
    server.use(http.get('/api/dashboard', () => HttpResponse.json({ error: { code: 'test_failure', message: 'Boom' } }, { status: 500 }), { once: true }))
    const { user } = await renderApp('/', { as: 'owner' })
    // The page's own inline error carrying the API's message (a crash would show the generic route error instead).
    expect(await screen.findByText('Boom')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    // Going from the error view to the full page changes which hooks run before the early return; it must not crash.
    expect(await screen.findByRole('heading', { name: 'Total revenue' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument())
  })
})
