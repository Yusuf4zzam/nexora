import { chartColor } from '@/lib/chart'
import type { CategoryRevenue } from '@/types/api'
import type { DonutSlice } from './DonutChart'

/** Top five categories plus an aggregated "Other" slice. */
export function toSlices(categories: CategoryRevenue[], language: 'en' | 'ar', otherLabel: string): DonutSlice[] {
  const sorted = [...categories].sort((a, b) => b.revenue - a.revenue)
  const top = sorted.slice(0, 5).map((c, i) => ({ key: c.categoryId, label: language === 'ar' ? c.nameAr : c.name, value: c.revenue, color: chartColor(i) }))
  const rest = sorted.slice(5).reduce((s, c) => s + c.revenue, 0)
  return rest > 0 ? [...top, { key: 'other', label: otherLabel, value: rest, color: 'var(--muted-foreground)' }] : top
}
