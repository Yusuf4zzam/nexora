import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { NotFoundPage } from '@/app/NotFoundPage'
import { Can } from '@/components/shared/Can'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState } from '@/components/shared/ErrorState'
import { Panel } from '@/components/shared/Panel'
import { ProductImage } from '@/components/shared/ProductImage'
import { ProductStatusBadge, StockBadge } from '@/components/shared/StatusBadges'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { stockStatus } from '@/domain/inventory-rules'
import { useFormatters } from '@/hooks/use-formatters'
import { isApiError } from '@/lib/api-client'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'
import { useCategories, useDeleteProduct, useProduct } from '../queries'

export function ProductDetailPage() {
  const { productId = '' } = useParams()
  const { t } = useTranslation()
  const f = useFormatters()
  const navigate = useNavigate()
  const language = useUiStore((s) => s.language)
  const { data: product, error, refetch } = useProduct(productId)
  const { data: categories } = useCategories()
  const remove = useDeleteProduct()
  const [confirming, setConfirming] = useState(false)
  const [active, setActive] = useState(0)

  if (isApiError(error) && error.status === 404) return <NotFoundPage />
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />
  if (!product) return <div className="space-y-4" role="status" aria-label={t('common.loading')}><Skeleton className="h-9 w-72" /><Skeleton className="h-96 rounded-xl" /></div>

  const category = categories?.find((c) => c.id === product.categoryId)
  const margin = product.price > 0 ? ((product.price - product.cost) / product.price) * 100 : 0
  const image = product.images[active] ?? product.images[0]

  return (
    <div>
      <Button asChild variant="ghost" size="sm" className="-ms-2 mb-3 text-muted-foreground">
        <Link to="/products"><ArrowLeft className="rtl:rotate-180" /> {t('products.backToProducts')}</Link>
      </Button>

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{product.name}</h1>
            <ProductStatusBadge status={product.status} />
            <StockBadge status={product.stockStatus} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            <span className="ltr-token">{product.sku}</span> · {category ? (language === 'ar' ? category.nameAr : category.name) : '—'}
          </p>
        </div>
        <div className="flex gap-2">
          <Can permission="products.edit">
            <Button asChild variant="outline"><Link to={`/products/${product.id}/edit`}><Pencil /> {t('common.edit')}</Link></Button>
          </Can>
          <Can permission="products.delete">
            <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setConfirming(true)}><Trash2 /> {t('common.delete')}</Button>
          </Can>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Panel>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-[minmax(0,18rem)_1fr]">
              <div>
                <ProductImage src={image} alt={product.name} className="aspect-square h-auto w-full rounded-xl" />
                {product.images.length > 1 && (
                  <ul className="mt-3 flex gap-2">
                    {product.images.map((src, i) => (
                      <li key={`${i}-${src.slice(0, 20)}`}>
                        <button type="button" onClick={() => setActive(i)} aria-label={t('products.images.show', { n: i + 1 })} aria-pressed={i === active} className={cn('rounded-lg outline-none ring-offset-2 ring-offset-card focus-visible:ring-2 focus-visible:ring-ring', i === active && 'ring-2 ring-primary')}>
                          <ProductImage src={src} className="size-14" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t('products.fields.description')}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{product.description || t('products.noDescription')}</p>
              </div>
            </div>
          </Panel>

          <Panel title={t('products.form.variants')} bodyClassName="px-0 pb-0">
            <Table>
              <caption className="sr-only">{t('products.form.variants')}</caption>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="ps-5 text-start">{t('products.variants.name')}</TableHead>
                  <TableHead className="text-start">SKU</TableHead>
                  <TableHead className="text-end">{t('products.fields.price')}</TableHead>
                  <TableHead className="text-end">{t('products.variants.stock')}</TableHead>
                  <TableHead className="pe-5 text-start">{t('common.status')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {product.variants.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="ps-5 font-medium">{v.name}</TableCell>
                    <TableCell className="text-muted-foreground"><span className="ltr-token font-mono text-[13px]">{v.sku}</span></TableCell>
                    <TableCell className="text-end tabular">{f.currency(v.price)}</TableCell>
                    <TableCell className="text-end tabular">{f.number(v.stock)}</TableCell>
                    <TableCell className="pe-5"><StockBadge status={stockStatus(v.stock, product.reorderPoint)} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title={t('products.form.pricing')}>
            <dl className="space-y-3 text-sm">
              {[
                [t('products.fields.price'), f.currency(product.price)],
                [t('products.fields.compareAt'), product.compareAtPrice ? f.currency(product.compareAtPrice) : '—'],
                [t('products.fields.cost'), f.currency(product.cost)],
                [t('products.detail.margin'), f.percent(margin, 0)],
              ].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium tabular">{v}</dd></div>)}
            </dl>
          </Panel>
          <Panel title={t('products.form.inventory')}>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t('products.detail.totalStock')}</dt><dd className="font-medium tabular">{f.number(product.stock)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t('products.fields.reorderPoint')}</dt><dd className="font-medium tabular">{f.number(product.reorderPoint)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{t('products.detail.updated')}</dt><dd className="font-medium">{f.date(product.updatedAt)}</dd></div>
            </dl>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('products.deleteConfirm.title', { name: product.name })}
        description={t('products.deleteConfirm.body')}
        confirmLabel={t('products.deleteConfirm.action')}
        destructive
        loading={remove.isPending}
        onConfirm={() => remove.mutate(product.id, { onSuccess: () => { void navigate('/products', { replace: true }) }, onSettled: () => setConfirming(false) })}
      />
    </div>
  )
}
