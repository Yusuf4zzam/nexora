import { api, type DataResponse } from '@/lib/api-client'
import type { InventoryRow, InventorySummary, MovementView } from '@/types/api'
import type { InventoryMovement, Paginated } from '@/types/domain'
import type { AdjustStockValues } from './schemas'

export interface StockFilters {
  q: string
  status: string
  category: string
  sort: string
  dir: string
  page: string
}

export interface MovementFilters {
  q: string
  type: string
  page: string
}

export type InventoryResponse = Paginated<InventoryRow> & { summary: InventorySummary }

export const inventoryApi = {
  levels: (f: StockFilters, signal?: AbortSignal) => api.get<InventoryResponse>('/api/inventory', { query: { ...f, page: Number(f.page) || 1, pageSize: 10 }, signal }),
  movements: (f: MovementFilters, signal?: AbortSignal) => api.get<Paginated<MovementView>>('/api/inventory/movements', { query: { ...f, page: Number(f.page) || 1, pageSize: 10 }, signal }),
  adjust: (values: AdjustStockValues) => api.post<DataResponse<InventoryMovement>>('/api/inventory/adjust', values).then((r) => r.data),
}
