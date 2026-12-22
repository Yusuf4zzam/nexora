import i18n from 'i18next'
import { afterEach, describe, expect, it } from 'vitest'
import '@/i18n'
import type { AnalyticsData } from '@/types/api'
import { buildReportCsv } from './report-export'

const base = {
  range: { from: '2026-03-01', to: '2026-03-02' },
  trend: [
    { date: '2026-03-01T00:00:00.000Z', revenue: 100.5, orders: 3, previousRevenue: 80 },
    { date: '2026-03-02T00:00:00.000Z', revenue: 0, orders: 0, previousRevenue: 20.25 },
  ],
  products: [
    { id: 'p1', name: '=HYPERLINK("http://evil.example","click")', sku: 'SKU-1', units: 4, orders: 2, revenue: 400, profit: 150, marginPct: 37.5 },
    { id: 'p2', name: 'Café, "Deluxe"', sku: 'SKU-2', units: 1, orders: 1, revenue: 10, profit: 2, marginPct: 20 },
  ],
  channels: [{ channel: 'web', revenue: 300, orders: 5 }],
  acquisition: [{ date: '2026-03-01T00:00:00.000Z', newCustomers: 2, newCustomerOrders: 2, returningOrders: 1 }],
} as unknown as AnalyticsData

afterEach(async () => {
  await i18n.changeLanguage('en')
})

describe('buildReportCsv()', () => {
  it('names files after the report and the range', () => {
    expect(buildReportCsv('trend', base, i18n.t.bind(i18n)).filename).toBe('nexora-revenue-trend-2026-03-01_2026-03-02.csv')
    expect(buildReportCsv('channels', base, i18n.t.bind(i18n)).filename).toBe('nexora-sales-channels-2026-03-01_2026-03-02.csv')
  })

  it('writes ISO dates and raw numbers so spreadsheets can sort and sum them', () => {
    const { csv } = buildReportCsv('trend', base, i18n.t.bind(i18n))
    expect(csv.split('\r\n')).toEqual([
      'Date,Revenue,Orders,Previous period revenue',
      '2026-03-01,100.5,3,80',
      '2026-03-02,0,0,20.25',
    ])
  })

  it('neutralises formulas in product names and quotes commas and quotes', () => {
    const { csv } = buildReportCsv('products', base, i18n.t.bind(i18n))
    const [, evil, cafe] = csv.split('\r\n')
    expect(evil!.startsWith(`"'=HYPERLINK(""http://evil.example"",""click"")"`)).toBe(true)
    expect(cafe!.startsWith('"Café, ""Deluxe"""')).toBe(true)
  })

  it('localises headers and channel names in Arabic while keeping the data identical', async () => {
    await i18n.changeLanguage('ar')
    const t = i18n.t.bind(i18n)
    const trend = buildReportCsv('trend', base, t).csv.split('\r\n')
    expect(trend[0]).toMatch(/[\u0600-\u06FF]/)
    expect(trend[1]).toBe('2026-03-01,100.5,3,80')
    expect(buildReportCsv('channels', base, t).csv.split('\r\n')[1]).toMatch(/[\u0600-\u06FF]/)
  })
})
