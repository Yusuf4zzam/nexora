import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { chartColor } from '@/lib/chart'
import { ChartTooltipCard } from './ChartTooltipCard'

export interface DonutSlice {
  key: string
  label: string
  value: number
  color?: string
}

interface DonutChartProps {
  data: DonutSlice[]
  ariaLabel: string
  formatValue: (value: number) => string
  height?: number
  centerLabel?: string
  centerValue?: string
}

export function DonutChart({ data, ariaLabel, formatValue, height = 200, centerLabel, centerValue }: DonutChartProps) {
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }} className="relative mx-auto w-full max-w-[220px]" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="label" innerRadius="66%" outerRadius="100%" paddingAngle={2} stroke="var(--card)" strokeWidth={2} cornerRadius={4} isAnimationActive={false}>
            {data.map((slice, i) => <Cell key={slice.key} fill={slice.color ?? chartColor(i)} />)}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              const p = payload?.[0]
              if (!active || !p) return null
              const slice = p.payload as DonutSlice
              return <ChartTooltipCard rows={[{ color: slice.color ?? 'var(--chart-1)', label: slice.label, value: formatValue(slice.value) }]} />
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      {centerValue && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-lg font-semibold tabular">{centerValue}</p>
            {centerLabel && <p className="text-[11px] text-muted-foreground">{centerLabel}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
