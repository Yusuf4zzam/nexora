import { Area, AreaChart, ResponsiveContainer } from 'recharts'

/** Decorative inline trend; the numeric value next to it carries the meaning. */
export function Sparkline({ values, color = 'var(--chart-1)', id }: { values: number[]; color?: string; id: string }) {
  const data = values.map((v, i) => ({ i, v }))
  return (
    <div aria-hidden="true" className="h-10 w-24" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} accessibilityLayer={false} margin={{ top: 2, right: 0, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={`spark-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} fill={`url(#spark-${id})`} dot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
