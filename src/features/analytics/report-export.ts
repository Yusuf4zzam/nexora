import type { TFunction } from 'i18next'
import { downloadCsv, toCsv } from '@/lib/csv'
import type { AnalyticsData } from '@/types/api'

export type ReportKind = 'trend' | 'products' | 'acquisition' | 'channels'

/** Builds a CSV for one report section; headers follow the active language. */
export function buildReportCsv(kind: ReportKind, data: AnalyticsData, t: TFunction): { filename: string; csv: string } {
  const day = (iso: string) => iso.slice(0, 10)
  const stamp = `${data.range.from}_${data.range.to}`
  switch (kind) {
    case 'trend':
      return {
        filename: `nexora-revenue-trend-${stamp}.csv`,
        csv: toCsv(
          [t('common.date'), t('analytics.metric.revenue'), t('analytics.metric.orders'), t('analytics.previousRevenue')],
          data.trend.map((p) => [day(p.date), p.revenue, p.orders, p.previousRevenue]),
        ),
      }
    case 'products':
      return {
        filename: `nexora-product-performance-${stamp}.csv`,
        csv: toCsv(
          [t('analytics.products.product'), 'SKU', t('analytics.products.units'), t('analytics.products.orders'), t('analytics.metric.revenue'), t('analytics.products.profit'), t('analytics.products.margin')],
          data.products.map((p) => [p.name, p.sku, p.units, p.orders, p.revenue, p.profit, `${p.marginPct}%`]),
        ),
      }
    case 'acquisition':
      return {
        filename: `nexora-customer-acquisition-${stamp}.csv`,
        csv: toCsv(
          [t('common.date'), t('analytics.acquisition.newCustomers'), t('analytics.acquisition.firstOrders'), t('analytics.acquisition.returningOrders')],
          data.acquisition.map((p) => [day(p.date), p.newCustomers, p.newCustomerOrders, p.returningOrders]),
        ),
      }
    case 'channels':
      return {
        filename: `nexora-sales-channels-${stamp}.csv`,
        csv: toCsv(
          [t('analytics.sales.channel'), t('analytics.metric.revenue'), t('analytics.metric.orders')],
          data.channels.map((c) => [t(`orders.channel.${c.channel}`), c.revenue, c.orders]),
        ),
      }
  }
}

export function exportReport(kind: ReportKind, data: AnalyticsData, t: TFunction) {
  const { filename, csv } = buildReportCsv(kind, data, t)
  downloadCsv(filename, csv)
}
