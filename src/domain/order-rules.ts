import type { OrderStatus, PaymentStatus } from '@/types/domain'

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const

/** Allowed forward transitions. Terminal states have none. */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}

export function nextStatuses(status: OrderStatus): readonly OrderStatus[] {
  return ORDER_TRANSITIONS[status]
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to)
}

/** Cancelling an order that has not shipped puts its units back into stock. */
export function restocksOnTransition(to: OrderStatus): boolean {
  return to === 'cancelled'
}

/** Payment status that results from moving an order into `to`. */
export function paymentAfterTransition(current: PaymentStatus, to: OrderStatus): PaymentStatus {
  if ((to === 'cancelled' || to === 'refunded') && current === 'paid') return 'refunded'
  if (to === 'delivered' && current === 'pending') return 'paid'
  return current
}

/** Orders that still need fulfilment work. */
export function isOpenOrder(status: OrderStatus): boolean {
  return status === 'pending' || status === 'processing' || status === 'shipped'
}

/** Orders that count toward revenue. */
export function countsAsRevenue(status: OrderStatus): boolean {
  return status !== 'cancelled' && status !== 'refunded'
}
