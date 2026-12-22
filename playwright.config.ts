import { defineConfig, devices } from '@playwright/test'

const PORT = 4173

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      // Uses the locally installed Chrome so no browser download is required.
      // In CI set PW_CHANNEL="" to use Playwright's bundled Chromium.
      use: { ...devices['Desktop Chrome'], channel: process.env.PW_CHANNEL === '' ? undefined : (process.env.PW_CHANNEL ?? 'chrome') },
    },
    // Opt-in cross-browser run: `npx playwright install firefox && npm run e2e:firefox`.
    ...(process.env.PW_FIREFOX ? [{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }] : []),
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
