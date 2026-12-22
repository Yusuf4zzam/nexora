import { Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/shared/EmptyState'
import { Panel } from '@/components/shared/Panel'
import { ProductImage } from '@/components/shared/ProductImage'
import { Skeleton } from '@/components/ui/skeleton'
import { can } from '@/domain/permissions'
import { useFormatters } from '@/hooks/use-formatters'
import { useRole } from '@/hooks/use-permission'
import type { TopProduct } from '@/types/api'

export function TopProducts({ products }: { products: TopProduct[] | undefined }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const role = useRole()
  const canOpen = can(role, 'products.view')
  const max = Math.max(...(products?.map((p) => p.revenue) ?? [1]), 1)

  return (
    <Panel id="top-products" title={t('dashboard.topProducts.title')} description={t('dashboard.topProducts.description')} className="h-full">
      {!products ? (
        <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
      ) : products.length === 0 ? (
        <EmptyState icon={Trophy} title={t('dashboard.topProducts.empty')} />
      ) : (
        <ol className="space-y-4">
          {products.map((p, index) => (
            <li key={p.productId} className="flex items-center gap-3">
              <span className="w-4 shrink-0 text-center text-xs font-semibold text-muted-foreground tabular">{f.number(index + 1)}</span>
              <ProductImage src={p.image} className="size-10" />
              <div className="min-w-0 flex-1">
                {canOpen ? (
                  <Link to={`/products/${p.productId}`} className="block truncate text-sm font-medium hover:text-primary hover:underline">{p.name}</Link>
                ) : (
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                )}
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <div className="h-full rounded-full bg-primary/80" style={{ width: `${(p.revenue / max) * 100}%` }} />
                </div>
              </div>
              <div className="shrink-0 text-end">
                <p className="text-sm font-semibold tabular">{f.currency(p.revenue, { maximumFractionDigits: 0 })}</p>
                <p className="text-xs text-muted-foreground tabular">{t('dashboard.topProducts.sold', { count: p.units, n: f.number(p.units) })}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
