/** Categorical palette (CSS vars so charts follow light/dark automatically). */
export const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
] as const

export const chartColor = (index: number) => CHART_COLORS[index % CHART_COLORS.length] as string

export const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 12 } as const
