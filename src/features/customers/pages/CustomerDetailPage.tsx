import { ArrowLeft, CalendarDays, Mail, MapPin, Phone } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { NotFoundPage } from '@/app/NotFoundPage'
import { ChartTooltipCard } from '@/components/charts/ChartTooltipCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { Panel } from '@/components/shared/Panel'
import { OrderStatusBadge, SegmentBadge } from '@/components/shared/StatusBadges'
import { StatTile } from '@/components/shared/StatTile'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { hueFromText } from '@/lib/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDirection } from '@/hooks/use-direction'
import { useFormatters } from '@/hooks/use-formatters'
import { usePermission } from '@/hooks/use-permission'
import { isApiError } from '@/lib/api-client'
import { AXIS_TICK } from '@/lib/chart'
import { CircleDollarSign, Receipt, ShoppingBag, ShoppingCart } from 'lucide-react'
import { useCustomer } from '../queries'

export function CustomerDetailPage() {
  const { customerId = '' } = useParams()
  const { t } = useTranslation()
  const f = useFormatters()
  const { isRtl } = useDirection()
  const canViewOrders = usePermission('orders.view')
  const { data, error, refetch } = useCustomer(customerId)

  if (isApiError(error) && error.status === 404) return <NotFoundPage />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!data) return <div className="space-y-4" role="status" aria-label={t('common.loading')}><Skeleton className="h-16 w-80" /><Skeleton className="h-28 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div>

  const { customer, orders, spendByMonth } = data
  const monthLabel = (m: string) => f.monthYear(`${m}-01T00:00:00Z`)

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="-ms-2 mb-3 text-muted-foreground">
        <Link to="/customers"><ArrowLeft className="rtl:rotate-180" /> {t('customers.backToCustomers')}</Link>
      </Button>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <UserAvatar name={customer.name} hue={hueFromText(customer.name)} className="size-14 text-lg" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{customer.name}</h1>
            <SegmentBadge segment={customer.segment} />
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            <li className="flex items-center gap-1.5"><Mail className="size-3.5" aria-hidden="true" /><span dir="ltr">{customer.email}</span></li>
            <li className="flex items-center gap-1.5"><Phone className="size-3.5" aria-hidden="true" /><span className="ltr-token">{customer.phone}</span></li>
            <li className="flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden="true" />{customer.city}, {customer.country}</li>
            <li className="flex items-center gap-1.5"><CalendarDays className="size-3.5" aria-hidden="true" />{t('customers.since', { date: f.date(customer.createdAt) })}</li>
          </ul>
        </div>
      </header>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={t('customers.stats.spent')} value={f.currency(customer.totalSpent)} icon={CircleDollarSign} tone="success" />
        <StatTile label={t('customers.stats.orders')} value={f.number(customer.ordersCount)} icon={ShoppingBag} />
        <StatTile label={t('customers.stats.aov')} value={f.currency(customer.averageOrderValue)} icon={Receipt} />
        <StatTile label={t('customers.stats.last')} value={customer.lastOrderAt ? f.date(customer.lastOrderAt) : '—'} icon={CalendarDays} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Panel title={t('customers.spendByMonth')} className="xl:col-span-1">
          {spendByMonth.length === 0 ? (
            <EmptyState icon={ShoppingCart} title={t('customers.noSpend')} />
          ) : (
            <div role="img" aria-label={t('customers.spendAria', { list: spendByMonth.map((s) => `${monthLabel(s.month)}: ${f.currency(s.spent, { maximumFractionDigits: 0 })}`).join(', ') })} className="h-60" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={spendByMonth} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                  <XAxis dataKey="month" tickFormatter={(m: string) => f.date(`${m}-01T00:00:00Z`, { month: 'short', day: undefined, year: undefined })} tick={AXIS_TICK} tickLine={false} axisLine={false} reversed={isRtl} />
                  <YAxis tickFormatter={(v: number) => f.currency(v, { compact: true })} tick={AXIS_TICK} tickLine={false} axisLine={false} width={isRtl ? 80 : 52} orientation={isRtl ? 'right' : 'left'} />
                  <Tooltip cursor={{ fill: 'var(--muted)', opacity: 0.5 }} content={({ active, payload }) => {
                    const p = payload?.[0]?.payload as { month: string; spent: number } | undefined
                    return active && p ? <ChartTooltipCard title={monthLabel(p.month)} rows={[{ color: 'var(--chart-1)', label: t('customers.stats.spent'), value: f.currency(p.spent) }]} /> : null
                  }} />
                  <Bar dataKey="spent" fill="var(--chart-1)" radius={[5, 5, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {customer.notes && <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground">{customer.notes}</p>}
        </Panel>

        <Panel title={t('customers.history')} className="xl:col-span-2" bodyClassName="px-0 pb-0">
          <Table>
            <caption className="sr-only">{t('customers.history')}</caption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="ps-5 text-start">{t('orders.columns.order')}</TableHead>
                <TableHead className="hidden text-start sm:table-cell">{t('orders.columns.date')}</TableHead>
                <TableHead className="text-start">{t('orders.columns.status')}</TableHead>
                <TableHead className="hidden text-end md:table-cell">{t('orders.csv.items')}</TableHead>
                <TableHead className="pe-5 text-end">{t('orders.columns.total')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.slice(0, 12).map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="ps-5 font-medium">{canViewOrders ? <Link to={`/orders/${o.id}`} className="hover:text-primary hover:underline"><span className="ltr-token tabular">{o.number}</span></Link> : <span className="ltr-token tabular">{o.number}</span>}</TableCell>
                  <TableCell className="hidden text-muted-foreground tabular sm:table-cell">{f.date(o.createdAt)}</TableCell>
                  <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                  <TableCell className="hidden text-end tabular md:table-cell">{f.number(o.items.reduce((s, i) => s + i.quantity, 0))}</TableCell>
                  <TableCell className="pe-5 text-end font-medium tabular">{f.currency(o.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {orders.length === 0 && <EmptyState icon={ShoppingCart} title={t('customers.noOrders')} />}
          {orders.length > 12 && <p className="border-t px-5 py-3 text-sm text-muted-foreground">{t('customers.showingLatest', { shown: f.number(12), total: f.number(orders.length) })}</p>}
        </Panel>
      </div>
    </div>
  )
}
