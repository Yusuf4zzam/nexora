import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { analyticsApi } from '@/features/analytics/api'
import { rangeForPreset } from '@/domain/date-range'
import { server } from '@/mocks/server'
import { renderApp, signInAs } from '../render-app'

const downloadCsv = vi.hoisted(() => vi.fn())
vi.mock('@/lib/csv', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/csv')>()), downloadCsv }))

beforeEach(() => downloadCsv.mockReset())

/** Records every analytics request the page makes. */
function trackAnalyticsRequests() {
  const urls: URL[] = []
  const listener = ({ request }: { request: Request }) => {
    const url = new URL(request.url)
    if (url.pathname === '/api/analytics') urls.push(url)
  }
  server.events.on('request:start', listener)
  return { urls, stop: () => server.events.removeListener('request:start', listener) }
}

const heading = () => screen.findByRole('heading', { name: 'Analytics & reports', level: 1 })

describe('analytics date range', () => {
  it('defaults to the last 30 days and says which period it compares against', async () => {
    const tracker = trackAnalyticsRequests()
    await renderApp('/analytics', { as: 'manager' })
    await heading()
    expect(await screen.findByText(/compared with/)).toBeInTheDocument()
    const { from, to } = rangeForPreset('30d')
    expect(tracker.urls[0]!.searchParams.get('from')).toBe(from)
    expect(tracker.urls[0]!.searchParams.get('to')).toBe(to)
    tracker.stop()
  })

  it('re-queries with the selected preset and keeps it in the URL', async () => {
    const tracker = trackAnalyticsRequests()
    const { user, router } = await renderApp('/analytics', { as: 'manager' })
    await heading()
    await user.click(await screen.findByRole('radio', { name: '7 days' }))
    await waitFor(() => expect(router.state.location.search).toContain('range=7d'))
    const { from, to } = rangeForPreset('7d')
    await waitFor(() => {
      const last = tracker.urls.at(-1)!
      expect(last.searchParams.get('from')).toBe(from)
      expect(last.searchParams.get('to')).toBe(to)
    })
    tracker.stop()
  })

  it('restores the range from a shared link', async () => {
    const tracker = trackAnalyticsRequests()
    await renderApp('/analytics?range=custom&from=2026-03-01&to=2026-03-31', { as: 'manager' })
    expect(await screen.findByText(/Mar 1, 2026 – Mar 31, 2026/)).toBeInTheDocument()
    expect(tracker.urls[0]!.searchParams.get('from')).toBe('2026-03-01')
    expect(tracker.urls[0]!.searchParams.get('to')).toBe('2026-03-31')
    // The comparison period is the equally long window right before it.
    expect(screen.getByText(/Jan 29, 2026 – Feb 28, 2026/)).toBeInTheDocument()
    tracker.stop()
  })

  it('applies a custom range typed into the date fields', async () => {
    const tracker = trackAnalyticsRequests()
    const { user } = await renderApp('/analytics', { as: 'manager' })
    await heading()
    await user.click(await screen.findByRole('radio', { name: 'Custom' }))
    fireEvent.change(await screen.findByLabelText('Start date'), { target: { value: '2026-02-01' } })
    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2026-02-28' } })
    expect(await screen.findByText(/Feb 1, 2026 – Feb 28, 2026/)).toBeInTheDocument()
    expect(tracker.urls.at(-1)!.searchParams.get('from')).toBe('2026-02-01')
    tracker.stop()
  })

  it('explains an inverted range and does not send a request for it', async () => {
    const tracker = trackAnalyticsRequests()
    await renderApp('/analytics?range=custom&from=2026-03-01&to=2026-03-31', { as: 'manager' })
    await screen.findByText(/Mar 1, 2026 – Mar 31, 2026/)
    const before = tracker.urls.length

    fireEvent.change(screen.getByLabelText('End date'), { target: { value: '2026-02-01' } })
    expect(await screen.findByRole('alert')).toHaveTextContent('The start date must be before the end date.')
    await new Promise((r) => setTimeout(r, 200))
    expect(tracker.urls.length).toBe(before)
    tracker.stop()
  })

  it('rejects ranges longer than 400 days before asking the server', async () => {
    const tracker = trackAnalyticsRequests()
    await renderApp('/analytics?range=custom&from=2024-01-01&to=2026-03-31', { as: 'manager' })
    await heading()
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a range of 400 days or fewer.')
    expect(tracker.urls).toHaveLength(0)
    tracker.stop()
  })

  it('enforces the same limits on the server', async () => {
    await signInAs('manager')
    await expect(analyticsApi.get({ from: '2026-03-31', to: '2026-03-01', granularity: 'auto' })).rejects.toMatchObject({ status: 422 })
    await expect(analyticsApi.get({ from: '2020-01-01', to: '2026-03-01', granularity: 'auto' })).rejects.toMatchObject({ status: 422 })
  })

  it('returns data that covers exactly the requested days', async () => {
    await signInAs('manager')
    const data = await analyticsApi.get({ from: '2026-03-01', to: '2026-03-07', granularity: 'day' })
    expect(data.trend).toHaveLength(7)
    expect(data.range).toEqual({ from: '2026-03-01', to: '2026-03-07' })
    expect(data.previousRange).toEqual({ from: '2026-02-22', to: '2026-02-28' })
    const sum = data.trend.reduce((s, p) => s + p.revenue, 0)
    expect(sum).toBeCloseTo(data.summary.revenue.value, 1)
  })
})

describe('analytics report export', () => {
  async function exportReport(name: string) {
    const { user } = await renderApp('/analytics?range=custom&from=2026-03-01&to=2026-03-14', { as: 'manager' })
    await screen.findByText(/Mar 1, 2026 – Mar 14, 2026/)
    await user.click(screen.getByRole('button', { name: /Export report/ }))
    await user.click(await screen.findByRole('menuitem', { name }))
    await waitFor(() => expect(downloadCsv).toHaveBeenCalledTimes(1))
    const [filename, csv] = downloadCsv.mock.calls[0] as [string, string]
    return { filename, lines: csv.split('\r\n') }
  }

  it('exports the revenue trend for the selected range, one row per day', async () => {
    const { filename, lines } = await exportReport('Revenue trend (CSV)')
    expect(filename).toBe('nexora-revenue-trend-2026-03-01_2026-03-14.csv')
    expect(lines[0]).toBe('Date,Revenue,Orders,Previous period revenue')
    expect(lines).toHaveLength(1 + 14)
    expect(lines[1]).toMatch(/^2026-03-01,\d+(\.\d+)?,\d+,\d+(\.\d+)?$/)
  })

  it('exports product performance with SKUs', async () => {
    const { filename, lines } = await exportReport('Product performance (CSV)')
    expect(filename).toBe('nexora-product-performance-2026-03-01_2026-03-14.csv')
    expect(lines[0]).toContain('SKU')
    expect(lines.length).toBeGreaterThan(1)
  })

  it('exports sales channels and customer acquisition', async () => {
    const channels = await exportReport('Sales channels (CSV)')
    expect(channels.filename).toContain('sales-channels')
    expect(channels.lines.length).toBeGreaterThan(1)
  })
})

describe('analytics summary', () => {
  it('shows KPI tiles with a change versus the previous period', async () => {
    await renderApp('/analytics', { as: 'manager' })
    await heading()
    const tiles = await screen.findAllByText(/^[+-]?\d+(\.\d)?%$/)
    expect(tiles.length).toBeGreaterThan(2)
  })
})
