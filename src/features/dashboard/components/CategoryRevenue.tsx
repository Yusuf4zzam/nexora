import { useTranslation } from 'react-i18next'
import { DonutChart } from '@/components/charts/DonutChart'
import { toSlices } from '@/components/charts/slices'
import { Panel } from '@/components/shared/Panel'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { PieChart } from 'lucide-react'
import { useFormatters } from '@/hooks/use-formatters'
import { useUiStore } from '@/stores/ui-store'
import type { CategoryRevenue as CategoryRevenueItem } from '@/types/api'

export function CategoryRevenue({ categories }: { categories: CategoryRevenueItem[] | undefined }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const language = useUiStore((s) => s.language)

  const slices = categories ? toSlices(categories, language, t('dashboard.other')) : []
  const total = slices.reduce((s, c) => s + c.value, 0)

  return (
    <Panel id="category-revenue" title={t('dashboard.categories.title')} description={t('dashboard.categories.description')} className="h-full">
      {!categories ? (
        <Skeleton className="mx-auto h-[200px] w-[200px] rounded-full" />
      ) : slices.length === 0 ? (
        <EmptyState icon={PieChart} title={t('dashboard.categories.empty')} />
      ) : (
        <div className="space-y-5">
          <DonutChart
            data={slices}
            height={188}
            ariaLabel={t('dashboard.categories.aria', { list: slices.map((s) => `${s.label} ${f.percent((s.value / total) * 100, 0)}`).join(', ') })}
            formatValue={(v) => f.currency(v, { maximumFractionDigits: 0 })}
            centerValue={f.currency(total, { compact: true })}
            centerLabel={t('dashboard.categories.center')}
          />
          <ul className="space-y-2.5">
            {slices.map((s) => (
              <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} />
                  <span className="truncate">{s.label}</span>
                </span>
                <span className="flex shrink-0 items-baseline gap-2 tabular">
                  <span className="font-medium">{f.currency(s.value, { maximumFractionDigits: 0 })}</span>
                  <span className="w-11 text-end text-xs text-muted-foreground">{f.percent((s.value / total) * 100, 0)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  )
}
