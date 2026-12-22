import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider } from 'react-router-dom'
import { AppProviders } from '@/app/providers'
import { createTestRouter } from '@/app/router'
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/features/auth/demo-accounts'
import { authApi } from '@/features/auth/api'
import { createQueryClient } from '@/lib/query-client'
import { useAuthStore } from '@/stores/auth-store'
import type { Role } from '@/types/domain'

/** Signs in through the real (mocked) API so the session exists server-side too. */
export async function signInAs(role: Role) {
  const account = DEMO_ACCOUNTS.find((a) => a.role === role)!
  const { token, user } = await authApi.login({ email: account.email, password: DEMO_PASSWORD })
  useAuthStore.getState().setSession(token, user)
  return user
}

interface Options {
  /** Pre-authenticated role; omit to start signed out. */
  as?: Role
}

/** Renders the whole app (routes, guards, providers) at `path`. */
export async function renderApp(path = '/', { as }: Options = {}) {
  if (as) await signInAs(as)
  const client = createQueryClient()
  // Tests assert on failures explicitly; don't retry or keep stale data around.
  client.setDefaultOptions({ queries: { retry: false, gcTime: 0 }, mutations: { retry: false } })
  const router = createTestRouter([path])
  const user = userEvent.setup()
  const utils = render(
    <QueryClientProvider client={client}>
      <AppProviders client={client}>
        <RouterProvider router={router} />
      </AppProviders>
    </QueryClientProvider>,
  )
  return { user, router, client, ...utils }
}
