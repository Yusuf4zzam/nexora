import { MoreHorizontal, PackageSearch, Pencil, Plus, Trash2, Eye } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type Column, type SortState } from '@/components/shared/DataTable'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { ProductImage } from '@/components/shared/ProductImage'
import { ProductStatusBadge, StockBadge } from '@/components/shared/StatusBadges'
import { SearchInput } from '@/components/shared/SearchInput'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useFormatters } from '@/hooks/use-formatters'
import { usePermission } from '@/hooks/use-permission'
import { useUrlState } from '@/hooks/use-url-state'
import { useUiStore } from '@/stores/ui-store'
import type { ProductView } from '@/types/api'
import type { ProductFilters } from '../api'
import { useCategories, useDeleteProduct, useProducts } from '../queries'

const DEFAULTS: ProductFilters = { q: '', category: 'all', status: 'all', stock: 'all', sort: 'updatedAt', dir: 'desc', page: '1' }

export function ProductsPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const navigate = useNavigate()
  const language = useUiStore((s) => s.language)
  const canDelete = usePermission('products.delete')
  const { state, update, reset } = useUrlState(DEFAULTS)
  const { data, isLoading, isFetching, error, refetch } = useProducts(state)
  const { data: categories } = useCategories()
  const remove = useDeleteProduct()
  const [toDelete, setToDelete] = useState<ProductView | null>(null)

  const categoryName = useMemo(() => new Map((categories ?? []).map((c) => [c.id, language === 'ar' ? c.nameAr : c.name])), [categories, language])
  const hasFilters = !!(state.q || state.category !== 'all' || state.status !== 'all' || state.stock !== 'all')
  const sort: SortState = { key: state.sort, dir: state.dir === 'asc' ? 'asc' : 'desc' }

  const columns = useMemo<Column<ProductView>[]>(() => [
    {
      id: 'name', header: t('products.fields.name'), sortKey: 'name',
      cell: (p) => (
        <div className="flex min-w-0 items-center gap-3">
          <ProductImage src={p.images[0]} className="size-11" />
          <div className="min-w-0">
            <Link to={`/products/${p.id}`} className="block max-w-56 truncate font-medium hover:text-primary hover:underline">{p.name}</Link>
            <p className="text-xs text-muted-foreground"><span className="ltr-token">{p.sku}</span> · {t('products.variantCount', { count: p.variants.length, n: f.number(p.variants.length) })}</p>
          </div>
        </div>
      ),
    },
    { id: 'category', header: t('products.fields.category'), hideBelow: 'lg', cell: (p) => <span className="text-muted-foreground">{categoryName.get(p.categoryId) ?? '—'}</span> },
    { id: 'status', header: t('products.fields.status'), hideBelow: 'md', cell: (p) => <ProductStatusBadge status={p.status} /> },
    { id: 'stock', header: t('products.columns.stock'), sortKey: 'stock', align: 'end', cell: (p) => (
      <div className="flex flex-col items-end gap-1"><span className="font-medium tabular">{f.number(p.stock)}</span><StockBadge status={p.stockStatus} /></div>
    ) },
    { id: 'price', header: t('products.fields.price'), sortKey: 'price', align: 'end', cell: (p) => <span className="font-medium tabular">{f.currency(p.price)}</span> },
    {
      id: 'actions', header: <span className="sr-only">{t('common.actions')}</span>, align: 'end',
      cell: (p) => (
        <div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={t('products.rowActions', { name: p.name })}><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild><Link to={`/products/${p.id}`}><Eye /> {t('products.view')}</Link></DropdownMenuItem>
              <Can permission="products.edit"><DropdownMenuItem asChild><Link to={`/products/${p.id}/edit`}><Pencil /> {t('common.edit')}</Link></DropdownMenuItem></Can>
              {canDelete && <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => setToDelete(p)}><Trash2 /> {t('common.delete')}</DropdownMenuItem></>}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [t, f, categoryName, canDelete])

  return (
    <>
      <PageHeader
        title={t('products.title')}
        description={t('products.description')}
        actions={<Can permission="products.create"><Button asChild><Link to="/products/new"><Plus /> {t('products.add')}</Link></Button></Can>}
      />
      <div className="surface overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
          <SearchInput className="lg:w-80" value={state.q} onChange={(v) => update({ q: v })} placeholder={t('products.searchPlaceholder')} />
          <div className="flex flex-wrap items-center gap-2 lg:ms-auto">
            <Select value={state.category} onValueChange={(v) => update({ category: v })}>
              <SelectTrigger className="w-44" aria-label={t('products.filters.category')}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('products.filters.allCategories')}</SelectItem>
                {categories?.map((c) => <SelectItem key={c.id} value={c.id}>{language === 'ar' ? c.nameAr : c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={state.status} onValueChange={(v) => update({ status: v })}>
              <SelectTrigger className="w-36" aria-label={t('products.filters.status')}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('products.filters.allStatuses')}</SelectItem>
                {(['active', 'draft', 'archived'] as const).map((s) => <SelectItem key={s} value={s}>{t(`products.status.${s}`)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={state.stock} onValueChange={(v) => update({ stock: v })}>
              <SelectTrigger className="w-40" aria-label={t('products.filters.stock')}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('products.filters.allStock')}</SelectItem>
                {(['in_stock', 'low', 'out'] as const).map((s) => <SelectItem key={s} value={s}>{t(`inventory.status.${s}`)}</SelectItem>)}
              </SelectContent>
            </Select>
            {hasFilters && <Button variant="ghost" size="sm" onClick={reset}>{t('common.clearFilters')}</Button>}
          </div>
        </div>
        <DataTable
          caption={t('products.title')}
          columns={columns}
          rows={data?.data}
          rowKey={(p) => p.id}
          isLoading={isLoading}
          isFetching={isFetching}
          error={error}
          onRetry={() => void refetch()}
          sort={sort}
          onSortChange={(s) => update({ sort: s.key, dir: s.dir })}
          onRowClick={(p) => navigate(`/products/${p.id}`)}
          skeletonRows={6}
          empty={hasFilters
            ? <EmptyState icon={PackageSearch} title={t('products.empty.filteredTitle')} description={t('products.empty.filteredBody')} action={<Button variant="outline" size="sm" onClick={reset}>{t('common.clearFilters')}</Button>} />
            : <EmptyState icon={PackageSearch} title={t('products.empty.title')} description={t('products.empty.body')} action={<Can permission="products.create"><Button asChild size="sm"><Link to="/products/new"><Plus /> {t('products.add')}</Link></Button></Can>} />}
        />
        <Pagination meta={data?.meta} onPageChange={(page) => update({ page: String(page) }, { keepPage: true })} />
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={t('products.deleteConfirm.title', { name: toDelete?.name ?? '' })}
        description={t('products.deleteConfirm.body')}
        confirmLabel={t('products.deleteConfirm.action')}
        destructive
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
      />
    </>
  )
}
