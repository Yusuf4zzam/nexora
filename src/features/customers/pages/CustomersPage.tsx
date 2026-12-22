import { UsersRound } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { DataTable, type Column, type SortState } from '@/components/shared/DataTable'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { SearchInput } from '@/components/shared/SearchInput'
import { SegmentBadge } from '@/components/shared/StatusBadges'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { hueFromText } from '@/lib/avatar'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CUSTOMER_SEGMENTS } from '@/domain/segments'
import { useFormatters } from '@/hooks/use-formatters'
import { useUrlState } from '@/hooks/use-url-state'
import { cn } from '@/lib/utils'
import type { CustomerView } from '@/types/domain'
import type { CustomerFilters } from '../api'
import { useCustomers } from '../queries'

const DEFAULTS: CustomerFilters = { q: '', segment: 'all', country: 'all', sort: 'totalSpent', dir: 'desc', page: '1' }

export function CustomersPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const navigate = useNavigate()
  const { state, update, reset } = useUrlState(DEFAULTS)
  const { data, isLoading, isFetching, error, refetch } = useCustomers(state)
  const hasFilters = !!(state.q || state.segment !== 'all' || state.country !== 'all')
  const sort: SortState = { key: state.sort, dir: state.dir === 'asc' ? 'asc' : 'desc' }

  const columns = useMemo<Column<CustomerView>[]>(() => [
    {
      id: 'name', header: t('customers.columns.customer'), sortKey: 'name',
      cell: (c) => (
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={c.name} hue={hueFromText(c.name)} className="size-9" />
          <div className="min-w-0">
            <Link to={`/customers/${c.id}`} className="block max-w-52 truncate font-medium hover:text-primary hover:underline">{c.name}</Link>
            <p className="max-w-52 truncate text-xs text-muted-foreground" dir="ltr">{c.email}</p>
          </div>
        </div>
      ),
    },
    { id: 'location', header: t('customers.columns.location'), hideBelow: 'lg', cell: (c) => <span className="text-muted-foreground">{c.city}, {c.country}</span> },
    { id: 'segment', header: t('customers.columns.segment'), hideBelow: 'sm', cell: (c) => <SegmentBadge segment={c.segment} /> },
    { id: 'orders', header: t('customers.columns.orders'), sortKey: 'ordersCount', align: 'end', hideBelow: 'md', cell: (c) => <span className="tabular">{f.number(c.ordersCount)}</span> },
    { id: 'spent', header: t('customers.columns.spent'), sortKey: 'totalSpent', align: 'end', cell: (c) => <span className="font-medium tabular">{f.currency(c.totalSpent)}</span> },
    { id: 'last', header: t('customers.columns.lastOrder'), sortKey: 'lastOrderAt', align: 'end', hideBelow: 'xl', cell: (c) => <span className="text-muted-foreground tabular">{c.lastOrderAt ? f.date(c.lastOrderAt) : '—'}</span> },
  ], [t, f])

  const counts = data?.facets.segments

  return (
    <>
      <PageHeader title={t('customers.title')} description={t('customers.description')} />

      <div role="group" aria-label={t('customers.segmentsLabel')} className="mb-4 flex flex-wrap gap-2">
        {(['all', ...CUSTOMER_SEGMENTS] as const).map((seg) => {
          const active = state.segment === seg
          return (
            <button
              key={seg} type="button" aria-pressed={active} onClick={() => update({ segment: seg })}
              className={cn('inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring', active && 'border-primary bg-accent text-accent-foreground')}
            >
              {seg === 'all' ? t('common.all') : t(`customers.segment.${seg}`)}
              <span className={cn('rounded-full bg-muted px-1.5 text-xs tabular text-muted-foreground', active && 'bg-primary/15 text-accent-foreground')}>{counts ? f.number(counts[seg] ?? 0) : '–'}</span>
            </button>
          )
        })}
      </div>

      <div className="surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
          <SearchInput className="lg:w-80" value={state.q} onChange={(v) => update({ q: v })} placeholder={t('customers.searchPlaceholder')} />
          <div className="flex flex-wrap items-center gap-2 lg:ms-auto">
            <Select value={state.country} onValueChange={(v) => update({ country: v })}>
              <SelectTrigger className="w-48" aria-label={t('customers.filters.country')}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('customers.filters.allCountries')}</SelectItem>
                {data?.facets.countries.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>{t('common.clearFilters')}</Button>}
          </div>
        </div>
        <DataTable
          caption={t('customers.title')} columns={columns} rows={data?.data} rowKey={(c) => c.id}
          isLoading={isLoading} isFetching={isFetching} error={error} onRetry={() => void refetch()}
          sort={sort} onSortChange={(s) => update({ sort: s.key, dir: s.dir })}
          onRowClick={(c) => navigate(`/customers/${c.id}`)}
          empty={<EmptyState icon={UsersRound} title={t('customers.empty.title')} description={t('customers.empty.body')} action={hasFilters ? <Button variant="outline" size="sm" onClick={reset}>{t('common.clearFilters')}</Button> : undefined} />}
        />
        <Pagination meta={data?.meta} onPageChange={(page) => update({ page: String(page) }, { keepPage: true })} />
      </div>
    </>
  )
}
