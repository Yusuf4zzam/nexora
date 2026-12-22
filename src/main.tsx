import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { MockApiBanner } from '@/app/MockApiBanner'
import { AppProviders } from '@/app/providers'
import { createAppRouter } from '@/app/router'
import { createQueryClient } from '@/lib/query-client'
import './index.css'

/**
 * There is no real backend: every /api/* call is answered by MSW in the browser,
 * backed by a localStorage "database". Nothing leaves the machine.
 */
async function enableMocking() {
  const { worker } = await import('@/mocks/browser')
  await worker.start({
    onUnhandledFrame: 'bypass',
    quiet: true,
    serviceWorker: { url: '/mockServiceWorker.js' },
  })
}

let mockApiFailed = false

enableMocking()
  .catch((err) => {
    mockApiFailed = true
    console.error('Failed to start the mock API', err)
  })
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <AppProviders client={createQueryClient()}>
          {mockApiFailed && <MockApiBanner />}
          <RouterProvider router={createAppRouter()} />
        </AppProviders>
      </StrictMode>,
    )
  })
