import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useFormatters } from '@/hooks/use-formatters'
import { cn } from '@/lib/utils'

/** Period-over-period delta pill. `invert` flips good/bad (e.g. cost metrics). */
export function ChangeBadge({ value, invert = false, className }: { value: number | null; invert?: boolean; className?: string }) {
  const { t } = useTranslation()
  const f = useFormatters()
  if (value === null) return <span className={cn('text-xs text-muted-foreground', className)}>{t('common.noBaseline')}</span>
  const up = value > 0
  const flat = value === 0
  const good = flat ? null : invert ? !up : up
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-medium tabular',
        good === null ? 'bg-muted text-muted-foreground' : good ? 'bg-success-soft text-success' : 'bg-danger-soft text-destructive',
        className,
      )}
    >
      <Icon className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />
      <span dir="ltr">{f.signedPercent(value)}</span>
      <span className="sr-only">{up ? t('common.increase') : flat ? t('common.noChange') : t('common.decrease')}</span>
    </span>
  )
}
