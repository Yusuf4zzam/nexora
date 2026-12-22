import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { customersApi, type CustomerFilters } from './api'

export const customerKeys = {
  list: (f: CustomerFilters) => ['customers', 'list', f] as const,
  detail: (id: string) => ['customers', 'detail', id] as const,
}

export function useCustomers(filters: CustomerFilters) {
  return useQuery({ queryKey: customerKeys.list(filters), queryFn: ({ signal }) => customersApi.list(filters, signal), placeholderData: keepPreviousData })
}

export function useCustomer(id: string) {
  return useQuery({ queryKey: customerKeys.detail(id), queryFn: ({ signal }) => customersApi.get(id, signal) })
}
