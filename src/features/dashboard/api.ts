import { api } from '@/lib/api-client'
import type { DashboardData } from '@/types/api'
import type { RangePreset } from '@/domain/date-range'

export const dashboardApi = {
  get: (range: RangePreset, signal?: AbortSignal) => api.get<DashboardData>('/api/dashboard', { query: { range }, signal }),
}
