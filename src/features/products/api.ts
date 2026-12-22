import { api, type DataResponse } from '@/lib/api-client'
import type { ProductView } from '@/types/api'
import type { Category, Paginated } from '@/types/domain'
import type { ProductFormValues } from './schemas'

export interface ProductFilters {
  q: string
  category: string
  status: string
  stock: string
  sort: string
  dir: string
  page: string
}

export const productsApi = {
  list: (filters: ProductFilters, signal?: AbortSignal) =>
    api.get<Paginated<ProductView>>('/api/products', { query: { ...filters, page: Number(filters.page) || 1, pageSize: 12 }, signal }),
  get: (id: string, signal?: AbortSignal) => api.get<DataResponse<ProductView>>(`/api/products/${id}`, { signal }).then((r) => r.data),
  create: (values: ProductFormValues) => api.post<DataResponse<ProductView>>('/api/products', values).then((r) => r.data),
  update: ({ id, values }: { id: string; values: ProductFormValues }) =>
    api.put<DataResponse<ProductView>>(`/api/products/${id}`, values).then((r) => r.data),
  remove: (id: string) => api.delete<void>(`/api/products/${id}`),
  categories: () => api.get<DataResponse<Category[]>>('/api/categories').then((r) => r.data),
}
