import { z } from 'zod'
import { endOfDay, isValidDay, startOfDay } from '@/domain/date-range'
import { ORDER_STATUSES, canTransition, paymentAfterTransition, restocksOnTransition } from '@/domain/order-rules'
import type { Order, OrderStatus } from '@/types/domain'
import { newId } from '../db'
import { parseBody, route } from '../route'
import { compareValues, HttpError, intParam, logActivity, matches, paginate, save } from '../utils'
import { findOrder, toOrderView } from '../queries'
import type { Db } from '../db'


const statusBody = z.object({ status: z.enum(ORDER_STATUSES as unknown as [OrderStatus, ...OrderStatus[]]) })

function filterOrders(db: Db, url: URL) {
  const q = url.searchParams.get('q')?.trim() ?? ''
  const status = url.searchParams.get('status')
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  const customers = new Map(db.customers.map((c) => [c.id, c]))

  return db.orders.filter((o) => {
    if (status && status !== 'all' && o.status !== status) return false
    if (isValidDay(from) && Date.parse(o.createdAt) < startOfDay(from)) return false
    if (isValidDay(to) && Date.parse(o.createdAt) > endOfDay(to)) return false
    if (q) {
      const c = customers.get(o.customerId)
      if (!matches(o.number, q) && !matches(c?.name ?? '', q) && !matches(c?.email ?? '', q)) return false
    }
    return true
  })
}

type SortKey = 'createdAt' | 'number' | 'customer' | 'total' | 'status'

function sortOrders(db: Db, orders: Order[], key: SortKey, dir: 'asc' | 'desc') {
  const customers = new Map(db.customers.map((c) => [c.id, c.name]))
  const pick = (o: Order): string | number => {
    switch (key) {
      case 'number': return Number(o.number.slice(3))
      case 'customer': return customers.get(o.customerId) ?? ''
      case 'total': return o.total
      case 'status': return o.status
      default: return o.createdAt
    }
  }
  return [...orders].sort((a, b) => compareValues(pick(a), pick(b), dir) || b.createdAt.localeCompare(a.createdAt))
}

export const orderHandlers = [
  // Registered before :id so "export" is not treated as an id.
  route('get', '/api/orders/export', { permission: 'orders.export' }, ({ url, db }) => {
    const sorted = sortOrders(db, filterOrders(db, url), 'createdAt', 'desc')
    return { data: sorted.map((o) => toOrderView(db, o)) }
  }),

  route('get', '/api/orders', { permission: 'orders.view' }, ({ url, db }) => {
    const key = (url.searchParams.get('sort') ?? 'createdAt') as SortKey
    const dir = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc'
    const sorted = sortOrders(db, filterOrders(db, url), key, dir)
    const { data, meta } = paginate(sorted, intParam(url, 'page', 1), intParam(url, 'pageSize', 10, 1, 100))
    return { data: data.map((o) => toOrderView(db, o)), meta }
  }),

  route<{ id: string }>('get', '/api/orders/:id', { permission: 'orders.view' }, ({ params, db }) => ({
    data: toOrderView(db, findOrder(db, params.id)),
  })),

  route<{ id: string }>('patch', '/api/orders/:id/status', { permission: 'orders.update' }, async ({ params, request, db, user }) => {
    const { status } = await parseBody(request, statusBody)
    const order = findOrder(db, params.id)
    if (!canTransition(order.status, status)) {
      throw new HttpError(409, 'invalid_transition', `An order that is ${order.status} cannot become ${status}.`)
    }
    const now = new Date().toISOString()
    if (restocksOnTransition(status)) {
      for (const item of order.items) {
        const product = db.products.find((p) => p.id === item.productId)
        const variant = product?.variants.find((v) => v.id === item.variantId)
        if (!variant) continue
        variant.stock += item.quantity
        db.movements.push({
          id: newId('mov'), productId: item.productId, variantId: item.variantId, type: 'return',
          quantity: item.quantity, balanceAfter: variant.stock, reason: `Cancelled ${order.number}`,
          orderId: order.id, userId: user.id, createdAt: now,
        })
      }
    }
    order.paymentStatus = paymentAfterTransition(order.paymentStatus, status)
    order.status = status
    order.updatedAt = now
    order.timeline.push({ status, at: now, by: user.id })
    logActivity('order_status', user, order.number, status)
    save()
    return { data: toOrderView(db, order) }
  }),
]
