import { Download, Eye, Loader2, MoreHorizontal, SearchX, ShoppingCart } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { DataTable, type Column, type SortState } from '@/components/shared/DataTable'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Can } from '@/components/shared/Can'
import { useFormatters } from '@/hooks/use-formatters'
import { usePermission } from '@/hooks/use-permission'
import { useUrlState } from '@/hooks/use-url-state'
import { getErrorMessage } from '@/lib/errors'
import { downloadCsv, toCsv } from '@/lib/csv'
import type { OrderView } from '@/types/domain'
import { ordersApi, type OrderFilters as Filters } from '../api'
import { OrderFilters } from '../components/OrderFilters'
import { OrderStatusMenu } from '../components/OrderStatusMenu'
import { useOrders } from '../queries'

const DEFAULTS: Filters = { q: '', status: 'all', from: '', to: '', sort: 'createdAt', dir: 'desc', page: '1' }

export function OrdersPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const navigate = useNavigate()
  const canExport = usePermission('orders.export')
  const { state, update, reset } = useUrlState(DEFAULTS)
  const [exporting, setExporting] = useState(false)
  const { data, isLoading, isFetching, error, refetch } = useOrders(state)

  const hasFilters = !!(state.q || state.status !== 'all' || state.from || state.to)
  const sort: SortState = { key: state.sort, dir: state.dir === 'asc' ? 'asc' : 'desc' }

  const exportCsv = useCallback(async () => {
    setExporting(true)
    try {
      const rows = await ordersApi.exportAll({ q: state.q, status: state.status, from: state.from, to: state.to })
      const csv = toCsv(
        [t('orders.columns.order'), t('orders.columns.date'), t('orders.columns.customer'), t('orders.csv.email'), t('orders.columns.status'), t('orders.columns.payment'), t('orders.csv.items'), t('orders.csv.subtotal'), t('orders.csv.shipping'), t('orders.csv.tax'), t('orders.csv.discount'), t('orders.columns.total')],
        rows.map((o) => [o.number, o.createdAt.slice(0, 10), o.customer.name, o.customer.email, t(`orders.status.${o.status}`), t(`orders.payment.${o.paymentStatus}`), o.items.reduce((s, i) => s + i.quantity, 0), o.subtotal, o.shipping, o.tax, o.discount, o.total]),
      )
      downloadCsv(`nexora-orders-${new Date().toISOString().slice(0, 10)}.csv`, csv)
      toast.success(t('orders.exported', { count: rows.length, n: f.number(rows.length) }))
    } catch (err) {
      toast.error(getErrorMessage(err, t))
    } finally {
      setExporting(false)
    }
  }, [state.q, state.status, state.from, state.to, t, f])

  const columns = useMemo<Column<OrderView>[]>(
    () => [
      {
        id: 'number', header: t('orders.columns.order'), sortKey: 'number',
        cell: (o) => <Link to={`/orders/${o.id}`} className="font-medium text-foreground hover:text-primary hover:underline"><span className="ltr-token tabular">{o.number}</span></Link>,
      },
      { id: 'date', header: t('orders.columns.date'), sortKey: 'createdAt', hideBelow: 'sm', cell: (o) => <span className="text-muted-foreground tabular">{f.date(o.createdAt)}</span> },
      {
        id: 'customer', header: t('orders.columns.customer'), sortKey: 'customer',
        cell: (o) => (
          <div className="min-w-0 max-w-52">
            <p className="truncate font-medium">{o.customer.name}</p>
            <p className="truncate text-xs text-muted-foreground" dir="ltr">{o.customer.email}</p>
          </div>
        ),
      },
      { id: 'status', header: t('orders.columns.status'), sortKey: 'status', cell: (o) => <OrderStatusBadge status={o.status} /> },
      { id: 'payment', header: t('orders.columns.payment'), hideBelow: 'lg', cell: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
      { id: 'total', header: t('orders.columns.total'), sortKey: 'total', align: 'end', cell: (o) => <span className="font-medium tabular">{f.currency(o.total)}</span> },
      {
        id: 'actions', header: <span className="sr-only">{t('common.actions')}</span>, align: 'end',
        cell: (o) => (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={t('orders.rowActions', { number: o.number })}><MoreHorizontal /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild><Link to={`/orders/${o.id}`}><Eye /> {t('orders.viewDetails')}</Link></DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Can permission="orders.update">
              <OrderStatusMenu order={o} variant="ghost" size="xs" />
            </Can>
          </div>
        ),
      },
    ],
    [t, f],
  )

  return (
    <>
      <PageHeader
        title={t('orders.title')}
        description={t('orders.description')}
        actions={canExport && (
          <Button variant="outline" onClick={() => void exportCsv()} disabled={exporting}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />}
            {exporting ? t('common.exporting') : t('common.exportCsv')}
          </Button>
        )}
      />
      <div className="surface overflow-hidden">
        <OrderFilters
          q={state.q} status={state.status} from={state.from} to={state.to}
          onChange={(patch) => update(patch)} onClear={reset} hasFilters={hasFilters}
        />
        <DataTable
          caption={t('orders.title')}
          columns={columns}
          rows={data?.data}
          rowKey={(o) => o.id}
          isLoading={isLoading}
          isFetching={isFetching}
          error={error}
          onRetry={() => void refetch()}
          sort={sort}
          onSortChange={(s) => update({ sort: s.key, dir: s.dir })}
          onRowClick={(o) => navigate(`/orders/${o.id}`)}
          empty={
            hasFilters ? (
              <EmptyState icon={SearchX} title={t('orders.empty.filteredTitle')} description={t('orders.empty.filteredBody')} action={<Button variant="outline" size="sm" onClick={reset}>{t('common.clearFilters')}</Button>} />
            ) : (
              <EmptyState icon={ShoppingCart} title={t('orders.empty.title')} description={t('orders.empty.body')} />
            )
          }
        />
        <Pagination meta={data?.meta} onPageChange={(page) => update({ page: String(page) }, { keepPage: true })} />
      </div>
    </>
  )
}
