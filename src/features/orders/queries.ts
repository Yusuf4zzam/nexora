import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { ordersApi, type OrderFilters } from './api'

export const orderKeys = {
  all: ['orders'] as const,
  list: (f: OrderFilters) => ['orders', 'list', f] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
}

export function useOrders(filters: OrderFilters) {
  return useQuery({
    queryKey: orderKeys.list(filters),
    queryFn: ({ signal }) => ordersApi.list(filters, signal),
    placeholderData: keepPreviousData,
  })
}

export function useOrder(id: string) {
  return useQuery({ queryKey: orderKeys.detail(id), queryFn: ({ signal }) => ordersApi.get(id, signal) })
}

/**
 * A status change ripples outward: dashboards, stock levels (cancelling restocks)
 * and notifications all derive from orders, so those caches are invalidated too.
 */
export function useUpdateOrderStatus() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: ordersApi.updateStatus,
    onSuccess: (order) => {
      qc.setQueryData(orderKeys.detail(order.id), order)
      void qc.invalidateQueries({ queryKey: orderKeys.all })
      for (const key of ['dashboard', 'inventory', 'products', 'customers', 'analytics']) void qc.invalidateQueries({ queryKey: [key] })
      toast.success(t('orders.statusUpdated', { number: order.number, status: t(`orders.status.${order.status}`) }))
    },
  })
}
