import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { analyticsApi, type AnalyticsParams } from './api'

/** `enabled: false` is used while the chosen date range is invalid, so no doomed request is sent. */
export function useAnalytics(params: AnalyticsParams, enabled = true) {
  return useQuery({
    queryKey: ['analytics', params] as const,
    queryFn: ({ signal }) => analyticsApi.get(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}
