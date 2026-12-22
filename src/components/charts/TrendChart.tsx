import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { useDirection } from '@/hooks/use-direction'
import { useFormatters } from '@/hooks/use-formatters'
import { AXIS_TICK } from '@/lib/chart'
import type { Granularity, TrendPoint } from '@/types/api'
import { ChartTooltipCard } from './ChartTooltipCard'

interface TrendChartProps {
  data: TrendPoint[]
  metric: 'revenue' | 'orders'
  granularity: Granularity
  height?: number
  showPrevious?: boolean
  ariaLabel: string
}

/** Revenue/orders over time with an optional dashed previous-period overlay. */
export function TrendChart({ data, metric, granularity, height = 300, showPrevious = true, ariaLabel }: TrendChartProps) {
  const { t } = useTranslation()
  const f = useFormatters()
  const { isRtl } = useDirection()
  const isRevenue = metric === 'revenue'
  const fmtValue = (v: number) => (isRevenue ? f.currency(v, { maximumFractionDigits: 0 }) : f.number(v))
  const fmtTick = (v: number) => (isRevenue ? f.currency(v, { compact: true }) : f.compact(v))
  const fmtDate = (d: string) => (granularity === 'month' ? f.monthYear(d) : f.shortDay(d))
  const prevKey = isRevenue ? 'previousRevenue' : null

  return (
    <div role="img" aria-label={ariaLabel} style={{ height }} className="w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id={`fill-${metric}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
          <XAxis dataKey="date" tickFormatter={fmtDate} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={28} reversed={isRtl} tickMargin={8} />
          <YAxis tickFormatter={fmtTick} tick={AXIS_TICK} tickLine={false} axisLine={false} width={isRtl ? 80 : 56} orientation={isRtl ? 'right' : 'left'} />
          <Tooltip
            cursor={{ stroke: 'var(--ring)', strokeWidth: 1, strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TrendPoint | undefined
              if (!active || !point) return null
              return (
                <div dir={isRtl ? 'rtl' : 'ltr'}>
                  <ChartTooltipCard
                    title={fmtDate(point.date)}
                    rows={[
                      { color: 'var(--chart-1)', label: t(`dashboard.metric.${metric}`), value: fmtValue(point[metric]) },
                      ...(showPrevious && prevKey ? [{ color: 'var(--muted-foreground)', label: t('dashboard.previousPeriod'), value: fmtValue(point.previousRevenue), dashed: true }] : []),
                    ]}
                  />
                </div>
              )
            }}
          />
          {showPrevious && prevKey && (
            <Line type="monotone" dataKey={prevKey} stroke="var(--muted-foreground)" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="5 5" dot={false} activeDot={false} isAnimationActive={false} />
          )}
          <Area type="monotone" dataKey={metric} stroke="var(--chart-1)" strokeWidth={2.25} fill={`url(#fill-${metric})`} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
