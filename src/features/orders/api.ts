import { api, type DataResponse } from '@/lib/api-client'
import type { OrderStatus, OrderView, Paginated } from '@/types/domain'

export interface OrderFilters {
  q: string
  status: string
  from: string
  to: string
  sort: string
  dir: string
  page: string
}

const toQuery = (f: OrderFilters, pageSize: number) => ({ ...f, page: Number(f.page) || 1, pageSize })

export const ordersApi = {
  list: (filters: OrderFilters, signal?: AbortSignal) =>
    api.get<Paginated<OrderView>>('/api/orders', { query: toQuery(filters, 10), signal }),
  exportAll: (filters: Omit<OrderFilters, 'page' | 'sort' | 'dir'>) =>
    api.get<DataResponse<OrderView[]>>('/api/orders/export', { query: filters }).then((r) => r.data),
  get: (id: string, signal?: AbortSignal) => api.get<DataResponse<OrderView>>(`/api/orders/${id}`, { signal }).then((r) => r.data),
  updateStatus: ({ id, status }: { id: string; status: OrderStatus }) =>
    api.patch<DataResponse<OrderView>>(`/api/orders/${id}/status`, { status }).then((r) => r.data),
}
