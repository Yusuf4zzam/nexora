import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendChart } from '@/components/charts/TrendChart'
import { Panel } from '@/components/shared/Panel'
import { Skeleton } from '@/components/ui/skeleton'
import { ToggleGroup } from '@/components/shared/ToggleGroup'
import { useFormatters } from '@/hooks/use-formatters'
import type { DashboardData } from '@/types/api'

export function SalesOverview({ data }: { data: DashboardData | undefined }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue')

  const total = data?.trend.reduce((s, p) => s + p[metric], 0) ?? 0
  const summary = data
    ? t('dashboard.salesOverview.summary', { metric: t(`dashboard.metric.${metric}`), total: metric === 'revenue' ? f.currency(total, { maximumFractionDigits: 0 }) : f.number(total), from: f.date(data.range.from), to: f.date(data.range.to) })
    : ''

  return (
    <Panel
      id="sales-overview"
      title={t('dashboard.salesOverview.title')}
      description={t('dashboard.salesOverview.description')}
      className="h-full"
      action={
        <ToggleGroup
          value={metric}
          onChange={setMetric}
          label={t('dashboard.salesOverview.metric')}
          options={[{ value: 'revenue', label: t('dashboard.metric.revenue') }, { value: 'orders', label: t('dashboard.metric.orders') }]}
        />
      }
    >
      {data ? (
        <TrendChart data={data.trend} metric={metric} granularity={data.granularity} ariaLabel={summary} />
      ) : (
        <Skeleton className="h-[300px] w-full" />
      )}
    </Panel>
  )
}
