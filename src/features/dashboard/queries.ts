import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { RangePreset } from '@/domain/date-range'
import { dashboardApi } from './api'

export const dashboardKeys = { all: ['dashboard'] as const, range: (r: RangePreset) => ['dashboard', r] as const }

export function useDashboard(range: RangePreset) {
  return useQuery({
    queryKey: dashboardKeys.range(range),
    queryFn: ({ signal }) => dashboardApi.get(range, signal),
    placeholderData: keepPreviousData,
  })
}
