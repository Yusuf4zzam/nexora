import { CUSTOMER_SEGMENTS } from '@/domain/segments'
import type { CustomerDetail } from '@/types/api'
import type { CustomerView } from '@/types/domain'
import { route } from '../route'
import { compareValues, HttpError, intParam, matches, paginate } from '../utils'
import { customerViews, toOrderView } from '../queries'
import { countsAsRevenue } from '@/domain/order-rules'

export const customerHandlers = [
  route('get', '/api/customers', { permission: 'customers.view' }, ({ url, db }) => {
    const q = url.searchParams.get('q')?.trim() ?? ''
    const segment = url.searchParams.get('segment') ?? 'all'
    const country = url.searchParams.get('country') ?? 'all'
    const sort = url.searchParams.get('sort') ?? 'totalSpent'
    const dir = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc'

    const all = customerViews(db)
    const base = all.filter((c) => (country === 'all' || c.country === country) && (!q || matches(c.name, q) || matches(c.email, q)))
    const segmentCounts = Object.fromEntries(CUSTOMER_SEGMENTS.map((s) => [s, base.filter((c) => c.segment === s).length]))

    const pick = (c: CustomerView): string | number => {
      switch (sort) {
        case 'name': return c.name
        case 'ordersCount': return c.ordersCount
        case 'lastOrderAt': return c.lastOrderAt ?? ''
        case 'createdAt': return c.createdAt
        default: return c.totalSpent
      }
    }
    const rows = base.filter((c) => segment === 'all' || c.segment === segment).sort((a, b) => compareValues(pick(a), pick(b), dir))
    return {
      ...paginate(rows, intParam(url, 'page', 1), intParam(url, 'pageSize', 10, 1, 100)),
      facets: { segments: { all: base.length, ...segmentCounts }, countries: [...new Set(all.map((c) => c.country))].sort() },
    }
  }),

  route<{ id: string }>('get', '/api/customers/:id', { permission: 'customers.view' }, ({ params, db }) => {
    const customer = customerViews(db).find((c) => c.id === params.id)
    if (!customer) throw new HttpError(404, 'not_found', 'Customer was not found.')
    const orders = db.orders
      .filter((o) => o.customerId === customer.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const spend = new Map<string, number>()
    for (const o of orders) {
      if (!countsAsRevenue(o.status)) continue
      const key = o.createdAt.slice(0, 7)
      spend.set(key, (spend.get(key) ?? 0) + o.total)
    }
    const detail: CustomerDetail = {
      customer,
      orders: orders.map((o) => toOrderView(db, o)),
      spendByMonth: [...spend.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, spent]) => ({ month, spent: Math.round(spent * 100) / 100 })),
    }
    return { data: detail }
  }),
]
