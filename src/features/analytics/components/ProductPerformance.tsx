import { PackageSearch } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/shared/EmptyState'
import { Panel } from '@/components/shared/Panel'
import { ProductImage } from '@/components/shared/ProductImage'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { can } from '@/domain/permissions'
import { useFormatters } from '@/hooks/use-formatters'
import { useRole } from '@/hooks/use-permission'
import type { ProductPerformance as Row } from '@/types/api'

export function ProductPerformance({ products }: { products: Row[] }) {
  const { t } = useTranslation()
  const f = useFormatters()
  const role = useRole()
  const max = Math.max(...products.map((p) => p.revenue), 1)

  return (
    <Panel title={t('analytics.products.title')} description={t('analytics.products.description')} bodyClassName="px-0 pb-0">
      {products.length === 0 ? (
        <EmptyState icon={PackageSearch} title={t('analytics.empty')} />
      ) : (
        <Table>
          <caption className="sr-only">{t('analytics.products.title')}</caption>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="ps-5 text-start">{t('analytics.products.product')}</TableHead>
              <TableHead className="hidden text-end sm:table-cell">{t('analytics.products.units')}</TableHead>
              <TableHead className="hidden text-end md:table-cell">{t('analytics.products.profit')}</TableHead>
              <TableHead className="hidden text-end md:table-cell">{t('analytics.products.margin')}</TableHead>
              <TableHead className="pe-5 text-end">{t('analytics.metric.revenue')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((p) => (
              <TableRow key={p.productId}>
                <TableCell className="ps-5">
                  <div className="flex items-center gap-3">
                    <ProductImage src={p.image} className="size-9" />
                    <div className="min-w-0">
                      {can(role, 'products.view') ? <Link to={`/products/${p.productId}`} className="block max-w-56 truncate font-medium hover:text-primary hover:underline">{p.name}</Link> : <span className="block max-w-56 truncate font-medium">{p.name}</span>}
                      <div className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-primary/80" style={{ width: `${(p.revenue / max) * 100}%` }} /></div>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="hidden text-end tabular sm:table-cell">{f.number(p.units)}</TableCell>
                <TableCell className="hidden text-end tabular md:table-cell">{f.currency(p.profit, { maximumFractionDigits: 0 })}</TableCell>
                <TableCell className="hidden text-end tabular md:table-cell">{f.percent(p.marginPct, 0)}</TableCell>
                <TableCell className="pe-5 text-end font-medium tabular">{f.currency(p.revenue, { maximumFractionDigits: 0 })}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Panel>
  )
}
