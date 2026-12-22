import { ChevronDown, CircleDollarSign, Download, PackageOpen, Receipt, ShoppingBag, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendChart } from '@/components/charts/TrendChart'
import { ChangeBadge } from '@/components/shared/ChangeBadge'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Panel } from '@/components/shared/Panel'
import { ToggleGroup } from '@/components/shared/ToggleGroup'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MAX_RANGE_DAYS, RANGE_DAYS, daysBetween, isValidDay, rangeForPreset, startOfDay, toDayKey, type Granularity } from '@/domain/date-range'
import { useFormatters } from '@/hooks/use-formatters'
import { useNow } from '@/hooks/use-now'
import { usePermission } from '@/hooks/use-permission'
import { useUrlState } from '@/hooks/use-url-state'
import { Acquisition } from '../components/Acquisition'
import { ProductPerformance } from '../components/ProductPerformance'
import { RangeControl, type RangeChoice } from '../components/RangeControl'
import { SalesPerformance } from '../components/SalesPerformance'
import { useAnalytics } from '../queries'
import { exportReport, type ReportKind } from '../report-export'
import type { Kpi } from '@/types/api'
import type { LucideIcon } from 'lucide-react'

const DEFAULTS = { range: '30d', from: '', to: '', gran: 'auto', tab: 'sales' }

function SummaryTile({ label, kpi, icon: Icon, format }: { label: string; kpi: Kpi | undefined; icon: LucideIcon; format: (v: number) => string }) {
  const { t } = useTranslation()
  return (
    <div className="surface p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground"><span>{label}</span><Icon className="size-4" aria-hidden="true" /></div>
      {kpi ? <p className="mt-2 text-2xl font-semibold tracking-tight tabular">{format(kpi.value)}</p> : <Skeleton className="mt-2 h-8 w-24" />}
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">{kpi ? <ChangeBadge value={kpi.changePct} /> : <Skeleton className="h-5 w-14" />}<span>{t('common.vsPrevious')}</span></div>
    </div>
  )
}

export function AnalyticsPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const canExport = usePermission('analytics.export')
  const { state, update } = useUrlState(DEFAULTS)
  const [metric, setMetric] = useState<'revenue' | 'orders'>('revenue')

  const now = useNow()
  const today = toDayKey(now)
  const range: RangeChoice = state.range === 'custom' || state.range in RANGE_DAYS ? (state.range as RangeChoice) : '30d'
  const preset = range === 'custom' ? null : rangeForPreset(range, now)
  const customFrom = isValidDay(state.from) ? state.from : rangeForPreset('30d', now).from
  const customTo = isValidDay(state.to) ? state.to : today
  const from = preset?.from ?? customFrom
  const to = preset?.to ?? customTo
  // Keep in step with the server's limits so a bad range is explained here instead of failing as a request.
  const rangeError = startOfDay(from) > startOfDay(to) ? 'validation.rangeOrder' : daysBetween(from, to) > MAX_RANGE_DAYS ? 'validation.rangeMax' : null
  const rangeInvalid = rangeError !== null
  const gran = (['day', 'week', 'month'].includes(state.gran) ? state.gran : 'auto') as 'auto' | Granularity

  const params = useMemo(() => ({ from, to, granularity: gran }), [from, to, gran])
  const { data, isFetching, error, refetch } = useAnalytics(params, !rangeInvalid)

  const REPORTS: { kind: ReportKind; label: string }[] = [
    { kind: 'trend', label: t('analytics.export.trend') },
    { kind: 'channels', label: t('analytics.export.channels') },
    { kind: 'products', label: t('analytics.export.products') },
    { kind: 'acquisition', label: t('analytics.export.acquisition') },
  ]

  return (
    <div aria-busy={isFetching}>
      <PageHeader
        title={t('analytics.title')}
        description={t('analytics.description')}
        actions={canExport && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" disabled={!data}><Download /> {t('analytics.export.button')} <ChevronDown /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {REPORTS.map((r) => <DropdownMenuItem key={r.kind} onSelect={() => data && exportReport(r.kind, data, t)}>{r.label}</DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <div className="mb-5">
        <RangeControl
          range={range} from={from} to={to} granularity={gran} today={today}
          fromError={rangeInvalid ? 'invalid' : undefined}
          onRangeChange={(r) => update(r === 'custom' ? { range: r, from, to } : { range: r, from: '', to: '' })}
          onDatesChange={(a, b) => update({ range: 'custom', from: a, to: b })}
          onGranularityChange={(g) => update({ gran: g })}
        />
        {rangeInvalid && <p role="alert" className="mt-2 text-sm font-medium text-destructive">{rangeError && t(rangeError)}</p>}
        {data && !rangeInvalid && <p className="mt-2 text-sm text-muted-foreground">{t('analytics.showing', { from: f.date(data.range.from), to: f.date(data.range.to), prevFrom: f.date(data.previousRange.from), prevTo: f.date(data.previousRange.to) })}</p>}
      </div>

      {error && !data ? (
        <Panel><ErrorState error={error} onRetry={() => void refetch()} /></Panel>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <SummaryTile label={t('analytics.summary.revenue')} kpi={data?.summary.revenue} icon={CircleDollarSign} format={(v) => f.currency(v, { maximumFractionDigits: 0 })} />
            <SummaryTile label={t('analytics.summary.orders')} kpi={data?.summary.orders} icon={ShoppingBag} format={(v) => f.number(v)} />
            <SummaryTile label={t('analytics.summary.aov')} kpi={data?.summary.aov} icon={Receipt} format={(v) => f.currency(v)} />
            <SummaryTile label={t('analytics.summary.units')} kpi={data?.summary.units} icon={PackageOpen} format={(v) => f.number(v)} />
            <SummaryTile label={t('analytics.summary.newCustomers')} kpi={data?.summary.newCustomers} icon={UserPlus} format={(v) => f.number(v)} />
          </div>

          <Panel
            className="mt-4" title={t('analytics.trend.title')} description={t('analytics.trend.description')}
            action={<ToggleGroup value={metric} onChange={setMetric} label={t('dashboard.salesOverview.metric')} options={[{ value: 'revenue', label: t('analytics.metric.revenue') }, { value: 'orders', label: t('analytics.metric.orders') }]} />}
          >
            {data ? (
              <TrendChart data={data.trend} metric={metric} granularity={data.granularity} height={320} ariaLabel={t('analytics.trend.aria', { metric: t(`analytics.metric.${metric}`), from: f.date(data.range.from), to: f.date(data.range.to) })} />
            ) : <Skeleton className="h-[320px] w-full" />}
          </Panel>

          <Tabs value={state.tab} onValueChange={(v) => update({ tab: v })} className="mt-4">
            <TabsList className="mb-3 max-w-full justify-start overflow-x-auto">
              <TabsTrigger value="sales">{t('analytics.tabs.sales')}</TabsTrigger>
              <TabsTrigger value="products">{t('analytics.tabs.products')}</TabsTrigger>
              <TabsTrigger value="customers">{t('analytics.tabs.customers')}</TabsTrigger>
            </TabsList>
            <TabsContent value="sales">{data ? <SalesPerformance data={data} /> : <Skeleton className="h-80 rounded-xl" />}</TabsContent>
            <TabsContent value="products">{data ? <ProductPerformance products={data.products} /> : <Skeleton className="h-80 rounded-xl" />}</TabsContent>
            <TabsContent value="customers">{data ? <Acquisition data={data} /> : <Skeleton className="h-80 rounded-xl" />}</TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}
