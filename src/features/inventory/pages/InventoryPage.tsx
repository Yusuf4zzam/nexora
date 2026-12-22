import { AlertTriangle, Boxes, CircleDollarSign, PackageX, SearchX, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { DataTable, type Column, type SortState } from '@/components/shared/DataTable'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { Pill, type Tone } from '@/components/shared/Pill'
import { ProductImage } from '@/components/shared/ProductImage'
import { SearchInput } from '@/components/shared/SearchInput'
import { StatTile } from '@/components/shared/StatTile'
import { StockBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useFormatters } from '@/hooks/use-formatters'
import { useUrlState } from '@/hooks/use-url-state'
import { useCategories } from '@/features/products/queries'
import { useUiStore } from '@/stores/ui-store'
import type { InventoryRow, MovementView } from '@/types/api'
import type { MovementType } from '@/types/domain'
import type { MovementFilters, StockFilters } from '../api'
import { AdjustStockDialog } from '../components/AdjustStockDialog'
import { useMovements, useStockLevels } from '../queries'

type Filters = StockFilters & { tab: string; mq: string; mtype: string; mpage: string }
const DEFAULTS: Filters = { tab: 'levels', q: '', status: 'all', category: 'all', sort: 'stock', dir: 'asc', page: '1', mq: '', mtype: 'all', mpage: '1' }

const MOVEMENT_TONE: Record<MovementType, Tone> = { initial: 'neutral', sale: 'info', restock: 'success', adjustment: 'primary', return: 'success', damage: 'danger' }
const MOVEMENT_TYPES: MovementType[] = ['sale', 'restock', 'return', 'adjustment', 'damage', 'initial']

export function InventoryPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const language = useUiStore((s) => s.language)
  const { state, update } = useUrlState(DEFAULTS)
  const [adjusting, setAdjusting] = useState<InventoryRow | null>(null)
  const { data: categories } = useCategories()

  const levelFilters: StockFilters = { q: state.q, status: state.status, category: state.category, sort: state.sort, dir: state.dir, page: state.page }
  const moveFilters: MovementFilters = { q: state.mq, type: state.mtype, page: state.mpage }
  const levels = useStockLevels(levelFilters)
  const movements = useMovements(moveFilters, state.tab === 'history')
  const summary = levels.data?.summary
  const hasFilters = !!(state.q || state.status !== 'all' || state.category !== 'all')
  const hasMoveFilters = !!(state.mq || state.mtype !== 'all')
  const sort: SortState = { key: state.sort, dir: state.dir === 'desc' ? 'desc' : 'asc' }

  const levelColumns = useMemo<Column<InventoryRow>[]>(() => [
    {
      id: 'name', header: t('inventory.columns.product'), sortKey: 'name',
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-3">
          <ProductImage src={r.image} className="size-10" />
          <div className="min-w-0">
            <Link to={`/products/${r.productId}`} className="block max-w-56 truncate font-medium hover:text-primary hover:underline">{r.productName}</Link>
            <p className="truncate text-xs text-muted-foreground">{r.variantName} · <span className="ltr-token font-mono">{r.sku}</span></p>
          </div>
        </div>
      ),
    },
    { id: 'status', header: t('common.status'), cell: (r) => <StockBadge status={r.status} /> },
    { id: 'stock', header: t('inventory.columns.onHand'), sortKey: 'stock', align: 'end', cell: (r) => <span className="font-medium tabular">{f.number(r.stock)}</span> },
    { id: 'reorder', header: t('inventory.columns.reorder'), align: 'end', hideBelow: 'md', cell: (r) => <span className="text-muted-foreground tabular">{f.number(r.reorderPoint)}</span> },
    { id: 'value', header: t('inventory.columns.value'), sortKey: 'value', align: 'end', hideBelow: 'lg', cell: (r) => <span className="tabular">{f.currency(r.value)}</span> },
    {
      id: 'actions', header: <span className="sr-only">{t('common.actions')}</span>, align: 'end',
      cell: (r) => (
        <Can permission="inventory.adjust">
          <Button variant="outline" size="sm" onClick={() => setAdjusting(r)} aria-label={t('inventory.adjust.for', { name: `${r.productName} ${r.variantName}` })}>
            <SlidersHorizontal /> <span className="hidden sm:inline">{t('inventory.adjust.button')}</span>
          </Button>
        </Can>
      ),
    },
  ], [t, f])

  const moveColumns = useMemo<Column<MovementView>[]>(() => [
    { id: 'date', header: t('inventory.history.when'), cell: (m) => <span className="text-muted-foreground tabular">{f.dateTime(m.createdAt)}</span> },
    {
      id: 'product', header: t('inventory.columns.product'),
      cell: (m) => <div className="min-w-0"><p className="max-w-52 truncate font-medium">{m.productName}</p><p className="truncate text-xs text-muted-foreground">{m.variantName} · <span className="ltr-token font-mono">{m.sku}</span></p></div>,
    },
    { id: 'type', header: t('inventory.history.type'), cell: (m) => <Pill tone={MOVEMENT_TONE[m.type]}>{t(`inventory.movement.${m.type}`)}</Pill> },
    {
      id: 'qty', header: t('inventory.history.change'), align: 'end',
      cell: (m) => <span dir="ltr" className={`font-semibold tabular ${m.quantity > 0 ? 'text-success' : 'text-destructive'}`}>{m.quantity > 0 ? '+' : '−'}{f.number(Math.abs(m.quantity))}</span>,
    },
    { id: 'balance', header: t('inventory.history.balance'), align: 'end', hideBelow: 'md', cell: (m) => <span className="tabular">{f.number(m.balanceAfter)}</span> },
    { id: 'reason', header: t('inventory.history.reason'), hideBelow: 'lg', cell: (m) => <span className="block max-w-56 truncate text-muted-foreground">{m.reason}</span> },
    { id: 'user', header: t('common.user'), hideBelow: 'xl', cell: (m) => <span className="text-muted-foreground">{m.userName ?? t('common.system')}</span> },
  ], [t, f])

  return (
    <>
      <PageHeader title={t('inventory.title')} description={t('inventory.description')} />

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={t('inventory.summary.units')} value={summary ? f.number(summary.totalUnits) : undefined} hint={summary ? t('inventory.summary.skus', { count: summary.totalSkus, n: f.number(summary.totalSkus) }) : undefined} icon={Boxes} />
        <StatTile label={t('inventory.summary.value')} value={summary ? f.currency(summary.inventoryValue, { maximumFractionDigits: 0 }) : undefined} hint={t('inventory.summary.valueHint')} icon={CircleDollarSign} tone="success" />
        <StatTile label={t('inventory.summary.low')} value={summary ? f.number(summary.lowStock) : undefined} icon={AlertTriangle} tone="warning" onClick={() => update({ tab: 'levels', status: state.status === 'low' ? 'all' : 'low' })} pressed={state.status === 'low'} />
        <StatTile label={t('inventory.summary.out')} value={summary ? f.number(summary.outOfStock) : undefined} icon={PackageX} tone="danger" onClick={() => update({ tab: 'levels', status: state.status === 'out' ? 'all' : 'out' })} pressed={state.status === 'out'} />
      </div>

      <Tabs value={state.tab} onValueChange={(v) => update({ tab: v }, { keepPage: true })}>
        <TabsList className="mb-3">
          <TabsTrigger value="levels">{t('inventory.tabs.levels')}</TabsTrigger>
          <TabsTrigger value="history">{t('inventory.tabs.history')}</TabsTrigger>
        </TabsList>

        <TabsContent value="levels">
          <div className="surface overflow-hidden">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
              <SearchInput className="lg:w-80" value={state.q} onChange={(v) => update({ q: v })} placeholder={t('inventory.searchPlaceholder')} />
              <div className="flex flex-wrap items-center gap-2 lg:ms-auto">
                <Select value={state.status} onValueChange={(v) => update({ status: v })}>
                  <SelectTrigger className="w-40" aria-label={t('inventory.filters.status')}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('inventory.filters.allStatuses')}</SelectItem>
                    {(['in_stock', 'low', 'out'] as const).map((s) => <SelectItem key={s} value={s}>{t(`inventory.status.${s}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={state.category} onValueChange={(v) => update({ category: v })}>
                  <SelectTrigger className="w-44" aria-label={t('products.filters.category')}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('products.filters.allCategories')}</SelectItem>
                    {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{language === 'ar' ? c.nameAr : c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {hasFilters && <Button variant="ghost" size="sm" onClick={() => update({ q: '', status: 'all', category: 'all' })}>{t('common.clearFilters')}</Button>}
              </div>
            </div>
            <DataTable
              caption={t('inventory.tabs.levels')} columns={levelColumns} rows={levels.data?.data} rowKey={(r) => r.variantId}
              isLoading={levels.isLoading} isFetching={levels.isFetching} error={levels.error} onRetry={() => void levels.refetch()}
              sort={sort} onSortChange={(s) => update({ sort: s.key, dir: s.dir })}
              empty={<EmptyState icon={SearchX} title={t('inventory.empty.title')} description={t('inventory.empty.body')} action={hasFilters ? <Button variant="outline" size="sm" onClick={() => update({ q: '', status: 'all', category: 'all' })}>{t('common.clearFilters')}</Button> : undefined} />}
            />
            <Pagination meta={levels.data?.meta} onPageChange={(page) => update({ page: String(page) }, { keepPage: true })} />
          </div>
        </TabsContent>
        <TabsContent value="history">
          <div className="surface overflow-hidden">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
              <SearchInput className="lg:w-80" value={state.mq} onChange={(v) => update({ mq: v, mpage: '1' }, { keepPage: true })} placeholder={t('inventory.history.searchPlaceholder')} />
              <div className="flex flex-wrap items-center gap-2 lg:ms-auto">
                <Select value={state.mtype} onValueChange={(v) => update({ mtype: v, mpage: '1' }, { keepPage: true })}>
                  <SelectTrigger className="w-44" aria-label={t('inventory.history.type')}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('inventory.history.allTypes')}</SelectItem>
                    {MOVEMENT_TYPES.map((m) => <SelectItem key={m} value={m}>{t(`inventory.movement.${m}`)}</SelectItem>)}
                  </SelectContent>
                </Select>
                {hasMoveFilters && <Button variant="ghost" size="sm" onClick={() => update({ mq: '', mtype: 'all', mpage: '1' }, { keepPage: true })}>{t('common.clearFilters')}</Button>}
              </div>
            </div>
            <DataTable
              caption={t('inventory.tabs.history')} columns={moveColumns} rows={movements.data?.data} rowKey={(m) => m.id}
              isLoading={movements.isLoading} isFetching={movements.isFetching} error={movements.error} onRetry={() => void movements.refetch()}
              empty={<EmptyState icon={SearchX} title={t('inventory.history.empty')} />}
            />
            <Pagination meta={movements.data?.meta} onPageChange={(page) => update({ mpage: String(page) }, { keepPage: true })} />
          </div>
        </TabsContent>
      </Tabs>

      <AdjustStockDialog row={adjusting} onOpenChange={(open) => !open && setAdjusting(null)} />
    </>
  )
}
