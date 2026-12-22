import { CircleDollarSign, Percent, ShoppingBag, UsersRound } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Panel } from '@/components/shared/Panel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { RangePreset } from '@/domain/date-range'
import { useFormatters } from '@/hooks/use-formatters'
import { useAuthStore } from '@/stores/auth-store'
import { ActivityFeed } from '../components/ActivityFeed'
import { CategoryRevenue } from '../components/CategoryRevenue'
import { KpiCard } from '../components/KpiCard'
import { LowStock } from '../components/LowStock'
import { RecentOrders } from '../components/RecentOrders'
import { SalesOverview } from '../components/SalesOverview'
import { TopProducts } from '../components/TopProducts'
import { useDashboard } from '../queries'

const RANGES: RangePreset[] = ['7d', '30d', '90d', '12m']

export function DashboardPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const user = useAuthStore((s) => s.user)
  const [range, setRange] = useState<RangePreset>('30d')
  const { data, error, isError, isFetching, refetch } = useDashboard(range)

  // Hooks stay above the early return below. The chart panels are the costliest part to render. Feeding them a deferred copy of the data lets React paint the
  // KPIs and lists first, then render the charts in an interruptible pass instead of one long blocking task.
  const chartData = useDeferredValue(data)

  if (isError && !data) {
    return (
      <>
        <PageHeader title={t('dashboard.title')} />
        <Panel><ErrorState error={error} onRetry={() => void refetch()} /></Panel>
      </>
    )
  }

  const revenueSpark = data?.trend.map((p) => p.revenue)
  const ordersSpark = data?.trend.map((p) => p.orders)

  return (
    <div aria-busy={isFetching}>
      <PageHeader
        title={t('dashboard.title')}
        description={t('dashboard.welcome', { name: user?.name.split(' ')[0] ?? '' })}
        actions={
          <Select value={range} onValueChange={(v) => setRange(v as RangePreset)}>
            <SelectTrigger className="w-44" aria-label={t('dashboard.range.label')}><SelectValue /></SelectTrigger>
            <SelectContent>
              {RANGES.map((r) => <SelectItem key={r} value={r}>{t(`dashboard.range.${r}`)}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard id="revenue" label={t('dashboard.kpi.revenue')} icon={CircleDollarSign} kpi={data?.kpis.revenue} format={(v) => f.currency(v, { maximumFractionDigits: 0 })} spark={revenueSpark} hasSpark tint="var(--chart-1)" />
        <KpiCard id="orders" label={t('dashboard.kpi.orders')} icon={ShoppingBag} kpi={data?.kpis.orders} format={(v) => f.number(v)} spark={ordersSpark} hasSpark tint="var(--chart-2)" />
        <KpiCard id="customers" label={t('dashboard.kpi.customers')} icon={UsersRound} kpi={data?.kpis.customers} format={(v) => f.number(v)} tint="var(--chart-5)" />
        <KpiCard id="conversion" label={t('dashboard.kpi.conversion')} icon={Percent} kpi={data?.kpis.conversion} format={(v) => f.percent(v, 2)} tint="var(--chart-3)" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2"><SalesOverview data={chartData} /></div>
        <CategoryRevenue categories={chartData?.categories} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2"><RecentOrders orders={data?.recentOrders} /></div>
        <TopProducts products={data?.topProducts} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <LowStock items={data?.lowStock} />
        <ActivityFeed items={data?.activity} />
      </div>
    </div>
  )
}
