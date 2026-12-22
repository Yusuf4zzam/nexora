import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ToggleGroup } from '@/components/shared/ToggleGroup'
import type { Granularity } from '@/domain/date-range'

export type RangeChoice = '7d' | '30d' | '90d' | '12m' | 'custom'

interface RangeControlProps {
  range: RangeChoice
  from: string
  to: string
  granularity: 'auto' | Granularity
  today: string
  fromError?: string
  onRangeChange: (range: RangeChoice) => void
  onDatesChange: (from: string, to: string) => void
  onGranularityChange: (g: 'auto' | Granularity) => void
}

export function RangeControl({ range, from, to, granularity, today, fromError, onRangeChange, onDatesChange, onGranularityChange }: RangeControlProps) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        value={range}
        onChange={onRangeChange}
        label={t('analytics.range.label')}
        options={(['7d', '30d', '90d', '12m', 'custom'] as const).map((r) => ({ value: r, label: t(`analytics.range.${r}`) }))}
      />
      {range === 'custom' && (
        <div className="flex w-full items-center gap-1.5 sm:w-auto">
          <Input type="date" value={from} max={to || today} onChange={(e) => onDatesChange(e.target.value, to)} aria-label={t('analytics.range.from')} aria-invalid={!!fromError} className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
          <span aria-hidden="true" className="text-muted-foreground">–</span>
          <Input type="date" value={to} min={from} max={today} onChange={(e) => onDatesChange(from, e.target.value)} aria-label={t('analytics.range.to')} className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
        </div>
      )}
      <Select value={granularity} onValueChange={(v) => onGranularityChange(v as 'auto' | Granularity)}>
        <SelectTrigger className="w-36" aria-label={t('analytics.granularity.label')}><SelectValue /></SelectTrigger>
        <SelectContent>
          {(['auto', 'day', 'week', 'month'] as const).map((g) => <SelectItem key={g} value={g}>{t(`analytics.granularity.${g}`)}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}
