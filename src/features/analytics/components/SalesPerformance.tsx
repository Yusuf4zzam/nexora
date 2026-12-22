import { Bar, BarChart, Cell, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { ChartTooltipCard } from '@/components/charts/ChartTooltipCard'
import { DonutChart } from '@/components/charts/DonutChart'
import { Panel } from '@/components/shared/Panel'
import { toSlices } from '@/components/charts/slices'
import { useDirection } from '@/hooks/use-direction'
import { useFormatters } from '@/hooks/use-formatters'
import { AXIS_TICK, chartColor } from '@/lib/chart'
import type { AnalyticsData } from '@/types/api'

export function SalesPerformance({ data }: { data: AnalyticsData }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const { isRtl, language } = useDirection()
  const channels = data.channels.map((c) => ({ ...c, label: t(`orders.channel.${c.channel}`) }))
  const slices = toSlices(data.categories, language, t('dashboard.other'))
  const total = slices.reduce((s, c) => s + c.value, 0)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Panel title={t('analytics.sales.byChannel')} description={t('analytics.sales.byChannelHint')} className="lg:col-span-3">
        <div role="img" aria-label={t('analytics.sales.channelAria', { list: channels.map((c) => `${c.label} ${f.currency(c.revenue, { maximumFractionDigits: 0 })}`).join(', ') })} className="h-72" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={channels} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
              <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} reversed={isRtl} />
              <YAxis tickFormatter={(v: number) => f.currency(v, { compact: true })} tick={AXIS_TICK} tickLine={false} axisLine={false} width={isRtl ? 80 : 56} orientation={isRtl ? 'right' : 'left'} />
              <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (typeof channels)[number] | undefined
                return active && p ? <ChartTooltipCard title={p.label} rows={[{ color: 'var(--chart-1)', label: t('analytics.metric.revenue'), value: f.currency(p.revenue) }, { color: 'var(--chart-2)', label: t('analytics.metric.orders'), value: f.number(p.orders) }]} /> : null
              }} />
              <Bar dataKey="revenue" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {channels.map((c, i) => <Cell key={c.channel} fill={chartColor(i)} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title={t('analytics.sales.byCategory')} description={t('analytics.sales.byCategoryHint')} className="lg:col-span-2">
        <DonutChart
          data={slices} height={190}
          ariaLabel={t('dashboard.categories.aria', { list: slices.map((s) => `${s.label} ${f.percent((s.value / (total || 1)) * 100, 0)}`).join(', ') })}
          formatValue={(v) => f.currency(v, { maximumFractionDigits: 0 })}
          centerValue={f.currency(total, { compact: true })} centerLabel={t('dashboard.categories.center')}
        />
        <ul className="mt-4 space-y-2">
          {slices.map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} /><span className="truncate">{s.label}</span></span>
              <span className="shrink-0 font-medium tabular">{f.percent((s.value / (total || 1)) * 100, 0)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}
