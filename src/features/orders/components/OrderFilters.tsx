import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SearchInput } from '@/components/shared/SearchInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ORDER_STATUSES } from '@/domain/order-rules'

interface OrderFiltersProps {
  q: string
  status: string
  from: string
  to: string
  onChange: (patch: Partial<{ q: string; status: string; from: string; to: string }>) => void
  onClear: () => void
  hasFilters: boolean
}

export function OrderFilters({ q, status, from, to, onChange, onClear, hasFilters }: OrderFiltersProps) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
      <SearchInput className="lg:w-80" value={q} onChange={(v) => onChange({ q: v })} placeholder={t('orders.searchPlaceholder')} />
      <div className="flex flex-wrap items-center gap-2 lg:ms-auto">
        <Select value={status} onValueChange={(v) => onChange({ status: v })}>
          <SelectTrigger className="w-40" aria-label={t('orders.filters.status')}><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('orders.filters.allStatuses')}</SelectItem>
            {ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{t(`orders.status.${s}`)}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex w-full items-center gap-1.5 sm:w-auto">
          <Input type="date" value={from} max={to || undefined} onChange={(e) => onChange({ from: e.target.value })} aria-label={t('orders.filters.from')} className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
          <span aria-hidden="true" className="text-muted-foreground">–</span>
          <Input type="date" value={to} min={from || undefined} onChange={(e) => onChange({ to: e.target.value })} aria-label={t('orders.filters.to')} className="min-w-0 flex-1 sm:w-[9.5rem] sm:flex-none" />
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onClear}><X /> {t('common.clearFilters')}</Button>
        )}
      </div>
    </div>
  )
}
