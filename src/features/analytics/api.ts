import { api } from '@/lib/api-client'
import type { AnalyticsData } from '@/types/api'

export interface AnalyticsParams {
  from: string
  to: string
  granularity: string
}

export const analyticsApi = {
  get: (p: AnalyticsParams, signal?: AbortSignal) =>
    api.get<AnalyticsData>('/api/analytics', { query: { from: p.from, to: p.to, granularity: p.granularity === 'auto' ? undefined : p.granularity }, signal }),
}
