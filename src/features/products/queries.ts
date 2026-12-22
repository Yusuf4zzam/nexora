import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { productsApi, type ProductFilters } from './api'

export const productKeys = {
  all: ['products'] as const,
  list: (f: ProductFilters) => ['products', 'list', f] as const,
  detail: (id: string) => ['products', 'detail', id] as const,
  categories: ['categories'] as const,
}

export function useProducts(filters: ProductFilters) {
  return useQuery({ queryKey: productKeys.list(filters), queryFn: ({ signal }) => productsApi.list(filters, signal), placeholderData: keepPreviousData })
}

export function useProduct(id: string) {
  return useQuery({ queryKey: productKeys.detail(id), queryFn: ({ signal }) => productsApi.get(id, signal) })
}

export function useCategories() {
  return useQuery({ queryKey: productKeys.categories, queryFn: productsApi.categories, staleTime: Infinity })
}

/** Products feed the dashboard, inventory and analytics views, so those are refreshed too. */
function useInvalidateCatalogue() {
  const qc = useQueryClient()
  return () => {
    for (const key of ['products', 'inventory', 'dashboard', 'analytics', 'notifications']) void qc.invalidateQueries({ queryKey: [key] })
  }
}

export function useCreateProduct() {
  const invalidate = useInvalidateCatalogue()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: productsApi.create,
    onSuccess: (p) => { invalidate(); toast.success(t('products.created', { name: p.name })) },
  })
}

export function useUpdateProduct() {
  const invalidate = useInvalidateCatalogue()
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: productsApi.update,
    onSuccess: (p) => { qc.setQueryData(productKeys.detail(p.id), p); invalidate(); toast.success(t('products.updated', { name: p.name })) },
  })
}

export function useDeleteProduct() {
  const invalidate = useInvalidateCatalogue()
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: productsApi.remove,
    onSuccess: (_d, id) => { qc.removeQueries({ queryKey: productKeys.detail(id) }); invalidate(); toast.success(t('products.deleted')) },
  })
}
