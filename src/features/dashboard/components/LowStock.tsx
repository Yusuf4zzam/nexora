import { PackageCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/shared/EmptyState'
import { Panel } from '@/components/shared/Panel'
import { ProductImage } from '@/components/shared/ProductImage'
import { StockBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { can } from '@/domain/permissions'
import { stockStatus } from '@/domain/inventory-rules'
import { useFormatters } from '@/hooks/use-formatters'
import { useRole } from '@/hooks/use-permission'
import type { LowStockItem } from '@/types/api'

export function LowStock({ items }: { items: LowStockItem[] | undefined }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const role = useRole()

  return (
    <Panel
      id="low-stock"
      title={t('dashboard.lowStock.title')}
      description={t('dashboard.lowStock.description')}
      className="h-full"
      action={can(role, 'inventory.view') ? <Button asChild variant="ghost" size="sm"><Link to="/inventory?status=low">{t('common.viewAll')}</Link></Button> : null}
    >
      {!items ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={PackageCheck} title={t('dashboard.lowStock.empty')} description={t('dashboard.lowStock.emptyHint')} />
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.variantId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <ProductImage src={item.image} className="size-10" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="truncate text-xs text-muted-foreground">{item.variantName} · <span className="ltr-token">{item.sku}</span></p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StockBadge status={stockStatus(item.stock, item.reorderPoint)} />
                <span className="text-xs text-muted-foreground tabular">{t('dashboard.lowStock.left', { count: item.stock, point: item.reorderPoint, left: f.number(item.stock), reorder: f.number(item.reorderPoint) })}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
