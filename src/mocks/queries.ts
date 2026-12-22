import { countsAsRevenue } from '@/domain/order-rules'
import { segmentOf } from '@/domain/segments'
import type { Customer, CustomerView, Order, OrderView, Product } from '@/types/domain'
import type { Db } from './db'
import { HttpError } from './utils'

export const productStock = (p: Product) => p.variants.reduce((s, v) => s + v.stock, 0)

export const productImage = (p: Product) => p.images[0] ?? 'gen:185:package'

export function toOrderView(db: Db, order: Order): OrderView {
  const customer = db.customers.find((c) => c.id === order.customerId)
  const actorNames: Record<string, string> = {}
  for (const entry of order.timeline) {
    if (entry.by && !actorNames[entry.by]) actorNames[entry.by] = db.users.find((u) => u.id === entry.by)?.name ?? 'Former member'
  }
  return {
    ...order,
    customer: { id: order.customerId, name: customer?.name ?? 'Deleted customer', email: customer?.email ?? '' },
    actorNames,
  }
}

export function customerViews(db: Db, now = Date.now()): CustomerView[] {
  const stats = new Map<string, { count: number; spent: number; last: string | null }>()
  for (const o of db.orders) {
    const s = stats.get(o.customerId) ?? { count: 0, spent: 0, last: null }
    if (o.status !== 'cancelled') {
      s.count += 1
      if (countsAsRevenue(o.status)) s.spent += o.total
      if (!s.last || o.createdAt > s.last) s.last = o.createdAt
    }
    stats.set(o.customerId, s)
  }
  return db.customers.map((c) => toCustomerView(c, stats.get(c.id), now))
}

function toCustomerView(c: Customer, s: { count: number; spent: number; last: string | null } | undefined, now: number): CustomerView {
  const ordersCount = s?.count ?? 0
  const totalSpent = Math.round((s?.spent ?? 0) * 100) / 100
  const lastOrderAt = s?.last ?? null
  return {
    ...c,
    ordersCount,
    totalSpent,
    averageOrderValue: ordersCount ? Math.round((totalSpent / ordersCount) * 100) / 100 : 0,
    lastOrderAt,
    segment: segmentOf({ ordersCount, totalSpent, lastOrderAt, createdAt: c.createdAt }, now),
  }
}

export function findOrder(db: Db, id: string): Order {
  const order = db.orders.find((o) => o.id === id)
  if (!order) throw new HttpError(404, 'not_found', 'Order was not found.')
  return order
}

export function findProduct(db: Db, id: string): Product {
  const product = db.products.find((p) => p.id === id)
  if (!product) throw new HttpError(404, 'not_found', 'Product was not found.')
  return product
}

export const round2 = (n: number) => Math.round(n * 100) / 100
