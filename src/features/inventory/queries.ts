import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { inventoryApi, type MovementFilters, type StockFilters } from './api'

export const inventoryKeys = {
  all: ['inventory'] as const,
  levels: (f: StockFilters) => ['inventory', 'levels', f] as const,
  movements: (f: MovementFilters) => ['inventory', 'movements', f] as const,
}

export function useStockLevels(filters: StockFilters) {
  return useQuery({ queryKey: inventoryKeys.levels(filters), queryFn: ({ signal }) => inventoryApi.levels(filters, signal), placeholderData: keepPreviousData })
}

export function useMovements(filters: MovementFilters, enabled = true) {
  return useQuery({ queryKey: inventoryKeys.movements(filters), queryFn: ({ signal }) => inventoryApi.movements(filters, signal), placeholderData: keepPreviousData, enabled })
}

export function useAdjustStock() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: inventoryApi.adjust,
    onSuccess: () => {
      for (const key of ['inventory', 'products', 'dashboard', 'notifications']) void qc.invalidateQueries({ queryKey: [key] })
      toast.success(t('inventory.adjusted'))
    },
  })
}
