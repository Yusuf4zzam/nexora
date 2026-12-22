import { ArrowLeft, Check, CircleDot, CreditCard, MapPin, StickyNote, User } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ErrorState } from '@/components/shared/ErrorState'
import { Panel } from '@/components/shared/Panel'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useFormatters } from '@/hooks/use-formatters'
import { usePermission } from '@/hooks/use-permission'
import { isApiError } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '@/types/domain'
import { OrderStatusMenu } from '../components/OrderStatusMenu'
import { useOrder } from '../queries'
import { NotFoundPage } from '@/app/NotFoundPage'

const FLOW: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered']

export function OrderDetailPage() {
  const { orderId = '' } = useParams()
  const { t } = useTranslation()
  const f = useFormatters()
  const canViewCustomer = usePermission('customers.view')
  const { data: order, isLoading, error, refetch } = useOrder(orderId)

  if (isApiError(error) && error.status === 404) return <NotFoundPage />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />

  if (isLoading || !order) {
    return (
      <div className="space-y-4" role="status" aria-label={t('common.loading')}>
        <Skeleton className="h-9 w-72" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-96 rounded-xl lg:col-span-2" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    )
  }

  const terminal = order.status === 'cancelled' || order.status === 'refunded'
  const reached = new Map(order.timeline.map((e) => [e.status, e]))
  const steps = terminal ? order.timeline.map((e) => e.status) : FLOW
  const currentIndex = steps.indexOf(order.status)

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="-ms-2 mb-3 text-muted-foreground">
        <Link to="/orders"><ArrowLeft className="rtl:rotate-180" /> {t('orders.backToOrders')}</Link>
      </Button>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{t('orders.orderNumber')} <span className="ltr-token tabular">{order.number}</span></h1>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t('orders.placedOn', { date: f.dateTime(order.createdAt) })}</p>
        </div>
        <OrderStatusMenu order={order} size="default" variant="default" />
      </header>

      <Panel title={t('orders.progress')} className="mb-4">
        <ol className="grid gap-4 sm:flex sm:items-start" aria-label={t('orders.progress')}>
          {steps.map((status, i) => {
            const entry = reached.get(status)
            const done = !!entry && i <= currentIndex
            const current = status === order.status
            return (
              <li key={`${status}-${i}`} className="relative flex flex-1 items-start gap-3 sm:flex-col sm:items-center sm:text-center" aria-current={current ? 'step' : undefined}>
                {i > 0 && <span aria-hidden="true" className={cn('absolute -top-0 start-[calc(-50%+1.25rem)] hidden h-0.5 w-[calc(100%-2.5rem)] sm:block', 'top-[1.1rem]', done ? 'bg-primary' : 'bg-border')} />}
                <span className={cn('z-10 grid size-9 shrink-0 place-items-center rounded-full border-2 bg-card', done ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground', terminal && current && 'border-destructive bg-destructive text-white')}>
                  {done && !current ? <Check className="size-4" /> : <CircleDot className="size-4" />}
                </span>
                <span>
                  <span className={cn('block text-sm font-medium', !done && 'text-muted-foreground')}>{t(`orders.status.${status}`)}</span>
                  <span className="block text-xs text-muted-foreground tabular">{entry ? f.dateTime(entry.at) : '—'}</span>
                  {entry?.by && <span className="block text-xs text-muted-foreground">{t('orders.by', { name: order.actorNames[entry.by] ?? '' })}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel title={t('orders.items')} bodyClassName="px-0 pb-0">
            <Table>
              <caption className="sr-only">{t('orders.items')}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="ps-5 text-start">{t('orders.detail.product')}</TableHead>
                  <TableHead className="text-end">{t('orders.detail.price')}</TableHead>
                  <TableHead className="text-end">{t('orders.detail.qty')}</TableHead>
                  <TableHead className="pe-5 text-end">{t('orders.columns.total')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.variantId}>
                    <TableCell className="ps-5">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.variantName} · <span className="ltr-token">{item.sku}</span></p>
                    </TableCell>
                    <TableCell className="text-end tabular">{f.currency(item.unitPrice)}</TableCell>
                    <TableCell className="text-end tabular">{f.number(item.quantity)}</TableCell>
                    <TableCell className="pe-5 text-end font-medium tabular">{f.currency(item.unitPrice * item.quantity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <dl className="space-y-2 border-t p-5 text-sm">
              {[
                [t('orders.csv.subtotal'), f.currency(order.subtotal)],
                ...(order.discount ? [[t('orders.csv.discount'), `−${f.currency(order.discount)}`]] : []),
                [t('orders.csv.shipping'), order.shipping ? f.currency(order.shipping) : t('orders.freeShipping')],
                [t('orders.csv.tax'), f.currency(order.tax)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between"><dt className="text-muted-foreground">{k}</dt><dd className="tabular">{v}</dd></div>
              ))}
              <div className="flex justify-between border-t pt-3 text-base font-semibold"><dt>{t('orders.columns.total')}</dt><dd className="tabular">{f.currency(order.total)}</dd></div>
            </dl>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t('orders.customer')}>
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><User className="size-4" /></span>
              <div className="min-w-0">
                {canViewCustomer ? (
                  <Link to={`/customers/${order.customer.id}`} className="font-medium hover:text-primary hover:underline">{order.customer.name}</Link>
                ) : (
                  <p className="font-medium">{order.customer.name}</p>
                )}
                <p className="truncate text-sm text-muted-foreground" dir="ltr">{order.customer.email}</p>
              </div>
            </div>
          </Panel>
          <Panel title={t('orders.shippingAddress')}>
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><MapPin className="size-4" /></span>
              <address className="text-sm not-italic leading-relaxed text-muted-foreground">
                {order.shippingAddress.line1}<br />{order.shippingAddress.city}, {order.shippingAddress.country}
              </address>
            </div>
          </Panel>
          <Panel title={t('orders.paymentTitle')}>
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><CreditCard className="size-4" /></span>
              <div className="space-y-1.5">
                <p className="text-sm font-medium">{t(`orders.method.${order.paymentMethod}`)}</p>
                <PaymentStatusBadge status={order.paymentStatus} />
                <p className="text-xs text-muted-foreground">{t('orders.channelLabel', { channel: t(`orders.channel.${order.channel}`) })}</p>
              </div>
            </div>
          </Panel>
          {order.note && (
            <Panel title={t('orders.noteTitle')}>
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-warning-soft text-warning"><StickyNote className="size-4" /></span>
                <p className="text-sm text-muted-foreground">{order.note}</p>
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
