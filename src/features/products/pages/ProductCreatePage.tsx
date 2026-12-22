import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { ProductForm } from '../components/ProductForm'
import { useCategories, useCreateProduct } from '../queries'

export function ProductCreatePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const categories = useCategories()
  const create = useCreateProduct()

  return (
    <>
      <PageHeader title={t('products.newTitle')} description={t('products.newDescription')} />
      {categories.isError ? (
        <ErrorState error={categories.error} onRetry={() => void categories.refetch()} />
      ) : !categories.data ? (
        <Skeleton className="h-96 rounded-xl" />
      ) : (
        <ProductForm
          categories={categories.data}
          submitLabel={t('products.createAction')}
          isSubmitting={create.isPending}
          cancelTo="/products"
          onSubmit={async (values) => {
            const product = await create.mutateAsync(values)
            void navigate(`/products/${product.id}`)
          }}
        />
      )}
    </>
  )
}
