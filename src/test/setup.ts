import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { __resetDbForTests } from '@/mocks/db'
import { server } from '@/mocks/server'
import { useAuthStore } from '@/stores/auth-store'
import { useUiStore } from '@/stores/ui-store'

// Lazy route chunks + parallel workers can exceed the 1s default on a busy machine.
configure({ asyncUtilTimeout: 5000 })

// jsdom does not implement these; Radix UI and Recharts rely on them.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver
window.HTMLElement.prototype.scrollIntoView ??= () => {}
window.HTMLElement.prototype.hasPointerCapture ??= () => false
window.HTMLElement.prototype.releasePointerCapture ??= () => {}
window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  cleanup()
  // Persisted Zustand stores live in memory too — reset them with localStorage.
  useAuthStore.setState({ token: null, user: null })
  useUiStore.setState({ theme: 'light', language: 'en', sidebarCollapsed: false })
  server.resetHandlers()
  localStorage.clear()
  __resetDbForTests()
})
afterAll(() => server.close())
