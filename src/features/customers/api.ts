import { api, type DataResponse } from '@/lib/api-client'
import type { CustomerDetail } from '@/types/api'
import type { CustomerSegment, CustomerView, Paginated } from '@/types/domain'

export interface CustomerFilters {
  q: string
  segment: string
  country: string
  sort: string
  dir: string
  page: string
}

export interface CustomersResponse extends Paginated<CustomerView> {
  facets: { segments: Record<CustomerSegment | 'all', number>; countries: string[] }
}

export const customersApi = {
  list: (f: CustomerFilters, signal?: AbortSignal) => api.get<CustomersResponse>('/api/customers', { query: { ...f, page: Number(f.page) || 1, pageSize: 10 }, signal }),
  get: (id: string, signal?: AbortSignal) => api.get<DataResponse<CustomerDetail>>(`/api/customers/${id}`, { signal }).then((r) => r.data),
}
