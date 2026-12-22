import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { ChartTooltipCard } from '@/components/charts/ChartTooltipCard'
import { Panel } from '@/components/shared/Panel'
import { useDirection } from '@/hooks/use-direction'
import { useFormatters } from '@/hooks/use-formatters'
import { AXIS_TICK } from '@/lib/chart'
import type { AcquisitionPoint, AnalyticsData } from '@/types/api'

export function Acquisition({ data }: { data: AnalyticsData }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const { isRtl } = useDirection()
  const fmtDate = (d: string) => (data.granularity === 'month' ? f.monthYear(d) : f.shortDay(d))
  const totalNew = data.acquisition.reduce((s, p) => s + p.newCustomers, 0)
  const maxCountry = Math.max(...data.countries.map((c) => c.customers), 1)

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
      <Panel title={t('analytics.acquisition.title')} description={t('analytics.acquisition.description', { count: totalNew, n: f.number(totalNew) })} className="lg:col-span-3">
        <div role="img" aria-label={t('analytics.acquisition.aria', { n: f.number(totalNew) })} className="h-72" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data.acquisition} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
              <XAxis dataKey="date" tickFormatter={fmtDate} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={28} reversed={isRtl} tickMargin={8} />
              <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} width={36} allowDecimals={false} orientation={isRtl ? 'right' : 'left'} />
              <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={({ active, payload }) => {
                const p = payload?.[0]?.payload as AcquisitionPoint | undefined
                return active && p ? (
                  <ChartTooltipCard title={fmtDate(p.date)} rows={[
                    { color: 'var(--chart-1)', label: t('analytics.acquisition.firstOrders'), value: f.number(p.newCustomerOrders) },
                    { color: 'var(--chart-2)', label: t('analytics.acquisition.returningOrders'), value: f.number(p.returningOrders) },
                    { color: 'var(--chart-3)', label: t('analytics.acquisition.newCustomers'), value: f.number(p.newCustomers) },
                  ]} />
                ) : null
              }} />
              <Legend verticalAlign="top" align={isRtl ? 'left' : 'right'} height={32} iconType="circle" iconSize={8} formatter={(v: string) => <span className="text-xs text-muted-foreground">{v}</span>} />
              <Bar dataKey="newCustomerOrders" name={t('analytics.acquisition.firstOrders')} stackId="o" fill="var(--chart-1)" maxBarSize={28} />
              <Bar dataKey="returningOrders" name={t('analytics.acquisition.returningOrders')} stackId="o" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Line type="monotone" dataKey="newCustomers" name={t('analytics.acquisition.newCustomers')} stroke="var(--chart-3)" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel title={t('analytics.acquisition.countries')} description={t('analytics.acquisition.countriesHint')} className="lg:col-span-2">
        <ol className="space-y-4">
          {data.countries.map((c) => (
            <li key={c.country}>
              <div className="mb-1.5 flex justify-between text-sm"><span>{c.country}</span><span className="font-medium tabular">{f.number(c.customers)}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-chart-5" style={{ width: `${(c.customers / maxCountry) * 100}%` }} /></div>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  )
}
