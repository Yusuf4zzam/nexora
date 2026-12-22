import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { NotFoundPage } from '@/app/NotFoundPage'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { isApiError } from '@/lib/api-client'
import { ProductForm } from '../components/ProductForm'
import { useCategories, useProduct, useUpdateProduct } from '../queries'
import type { ProductFormValues } from '../schemas'
import type { ProductView } from '@/types/api'

function toFormValues(p: ProductView): ProductFormValues {
  return {
    name: p.name, description: p.description, categoryId: p.categoryId, status: p.status, price: p.price,
    compareAtPrice: p.compareAtPrice, cost: p.cost, reorderPoint: p.reorderPoint, images: p.images,
    variants: p.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, price: v.price, stock: v.stock, options: v.options })),
  }
}

export function ProductEditPage() {
  const { productId = '' } = useParams()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const product = useProduct(productId)
  const categories = useCategories()
  const update = useUpdateProduct()

  if (isApiError(product.error) && product.error.status === 404) return <NotFoundPage />
  if (product.isError || categories.isError) return <ErrorState error={product.error ?? categories.error} onRetry={() => { void product.refetch(); void categories.refetch() }} />

  return (
    <>
      <PageHeader title={t('products.editTitle')} description={product.data?.name} />
      {!product.data || !categories.data ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <ProductForm
          // Re-mount if the server copy changes identity so defaults always match.
          key={`${product.data.id}-${product.data.updatedAt}`}
          categories={categories.data}
          initialValues={toFormValues(product.data)}
          submitLabel={t('common.saveChanges')}
          isSubmitting={update.isPending}
          cancelTo={`/products/${productId}`}
          onSubmit={async (values) => {
            await update.mutateAsync({ id: productId, values })
            void navigate(`/products/${productId}`)
          }}
        />
      )}
    </>
  )
}
