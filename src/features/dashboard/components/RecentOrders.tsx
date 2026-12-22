import { ShoppingCart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/shared/EmptyState'
import { Panel } from '@/components/shared/Panel'
import { OrderStatusBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { can } from '@/domain/permissions'
import { useFormatters } from '@/hooks/use-formatters'
import { useRole } from '@/hooks/use-permission'
import type { OrderView } from '@/types/domain'

export function RecentOrders({ orders }: { orders: OrderView[] | undefined }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const role = useRole()

  return (
    <Panel
      id="recent-orders"
      title={t('dashboard.recentOrders.title')}
      className="h-full"
      bodyClassName="px-0 pb-2"
      action={can(role, 'orders.view') ? <Button asChild variant="ghost" size="sm"><Link to="/orders">{t('common.viewAll')}</Link></Button> : null}
    >
      <Table>
        <caption className="sr-only">{t('dashboard.recentOrders.title')}</caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="ps-5 text-start">{t('orders.columns.order')}</TableHead>
            <TableHead className="text-start">{t('orders.columns.customer')}</TableHead>
            <TableHead className="hidden text-start sm:table-cell">{t('orders.columns.status')}</TableHead>
            <TableHead className="pe-5 text-end">{t('orders.columns.total')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!orders && Array.from({ length: 5 }).map((_, i) => (
            <TableRow key={i} className="hover:bg-transparent">
              {[0, 1, 2, 3].map((c) => <TableCell key={c} className="py-3"><Skeleton className="h-4 w-20" /></TableCell>)}
            </TableRow>
          ))}
          {orders?.map((o) => (
            <TableRow key={o.id}>
              <TableCell className="ps-5">
                <Link to={`/orders/${o.id}`} className="font-medium tabular hover:text-primary hover:underline"><span className="ltr-token">{o.number}</span></Link>
                <p className="text-xs text-muted-foreground">{f.relative(o.createdAt)}</p>
              </TableCell>
              <TableCell className="max-w-40 truncate">{o.customer.name}</TableCell>
              <TableCell className="hidden sm:table-cell"><OrderStatusBadge status={o.status} /></TableCell>
              <TableCell className="pe-5 text-end font-medium tabular">{f.currency(o.total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {orders?.length === 0 && <EmptyState icon={ShoppingCart} title={t('orders.empty.title')} />}
    </Panel>
  )
}
