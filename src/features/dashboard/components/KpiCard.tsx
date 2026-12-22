import type { LucideIcon } from 'lucide-react'
import { Sparkline } from '@/components/charts/Sparkline'
import { ChangeBadge } from '@/components/shared/ChangeBadge'
import { Skeleton } from '@/components/ui/skeleton'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import type { Kpi } from '@/types/api'

interface KpiCardProps {
  id: string
  label: string
  icon: LucideIcon
  kpi: Kpi | undefined
  format: (value: number) => string
  spark?: number[]
  /** This card shows a sparkline once data arrives; reserves its space meanwhile so the layout doesn't jump. */
  hasSpark?: boolean
  invert?: boolean
  tint?: string
}

export function KpiCard({ id, label, icon: Icon, kpi, format, spark, hasSpark, invert, tint = 'var(--chart-1)' }: KpiCardProps) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby={`kpi-${id}`} className="surface group relative overflow-hidden p-5 transition-shadow hover:shadow-pop">
      <div className="flex items-start justify-between gap-3">
        <h2 id={`kpi-${id}`} className="text-sm font-medium text-muted-foreground">{label}</h2>
        <span className="grid size-8 place-items-center rounded-lg" style={{ background: `color-mix(in oklch, ${tint} 14%, transparent)`, color: tint }}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        <div className="min-w-0">
          {kpi ? (
            <p className="truncate text-[1.75rem] font-semibold leading-none tracking-tight tabular">{format(kpi.value)}</p>
          ) : (
            <Skeleton className="h-8 w-28" />
          )}
          <div className={cn('mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground')}>
            {kpi ? <ChangeBadge value={kpi.changePct} invert={invert} /> : <Skeleton className="h-5 w-14" />}
            <span>{t('common.vsPrevious')}</span>
          </div>
        </div>
        {spark && spark.length > 1 ? <Sparkline values={spark} id={id} color={tint} /> : hasSpark && <Skeleton className="h-10 w-24" aria-hidden="true" />}
      </div>
    </section>
  )
}
