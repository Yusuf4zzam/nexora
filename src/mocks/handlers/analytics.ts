import { z } from 'zod'
import { MAX_RANGE_DAYS, daysBetween, endOfDay, isValidDay, previousRange, rangeForPreset, startOfDay, suggestGranularity } from '@/domain/date-range'
import { countsAsRevenue } from '@/domain/order-rules'
import type { AcquisitionPoint, AnalyticsData, ChannelPerformance, ProductPerformance } from '@/types/api'
import type { SalesChannel } from '@/types/domain'
import { route } from '../route'
import { HttpError } from '../utils'
import { bucketStarts, buildTrend, kpi, newCustomersIn, ordersIn, revenueByCategory, revenueOf, unitsOf } from '../analytics-calc'
import { productImage, round2 } from '../queries'

const granularitySchema = z.enum(['day', 'week', 'month'])

export const analyticsHandlers = [
  route('get', '/api/analytics', { permission: 'analytics.view' }, ({ url, db }) => {
    const defaults = rangeForPreset('30d')
    const fromParam = url.searchParams.get('from')
    const toParam = url.searchParams.get('to')
    const range = { from: isValidDay(fromParam) ? fromParam : defaults.from, to: isValidDay(toParam) ? toParam : defaults.to }
    if (startOfDay(range.from) > endOfDay(range.to)) throw new HttpError(422, 'validation_error', 'The start date must be before the end date.', { from: 'validation.rangeOrder' })
    if (daysBetween(range.from, range.to) > MAX_RANGE_DAYS) throw new HttpError(422, 'validation_error', 'Choose a range of 400 days or fewer.', { to: 'validation.rangeMax' })

    const parsed = granularitySchema.safeParse(url.searchParams.get('granularity'))
    const granularity = parsed.success ? parsed.data : suggestGranularity(range.from, range.to)
    const prev = previousRange(range.from, range.to)

    const current = ordersIn(db, range)
    const before = ordersIn(db, prev)
    const revenueOrders = current.filter((o) => countsAsRevenue(o.status))
    const prevRevenueOrders = before.filter((o) => countsAsRevenue(o.status))
    const aov = revenueOrders.length ? revenueOf(current) / revenueOrders.length : 0
    const prevAov = prevRevenueOrders.length ? revenueOf(before) / prevRevenueOrders.length : 0

    // Channels
    const channelTotals = new Map<SalesChannel, { revenue: number; orders: number }>()
    for (const o of revenueOrders) {
      const c = channelTotals.get(o.channel) ?? { revenue: 0, orders: 0 }
      c.revenue += o.total
      c.orders += 1
      channelTotals.set(o.channel, c)
    }
    const channels: ChannelPerformance[] = [...channelTotals.entries()]
      .map(([channel, v]) => ({ channel, revenue: round2(v.revenue), orders: v.orders }))
      .sort((a, b) => b.revenue - a.revenue)

    // Products
    const productById = new Map(db.products.map((p) => [p.id, p]))
    const perProduct = new Map<string, { units: number; orders: number; revenue: number; cost: number }>()
    for (const o of revenueOrders) {
      for (const it of o.items) {
        const p = productById.get(it.productId)
        const s = perProduct.get(it.productId) ?? { units: 0, orders: 0, revenue: 0, cost: 0 }
        s.units += it.quantity
        s.orders += 1
        s.revenue += it.quantity * it.unitPrice
        s.cost += it.quantity * (p?.cost ?? 0)
        perProduct.set(it.productId, s)
      }
    }
    const products: ProductPerformance[] = [...perProduct.entries()]
      .flatMap(([id, s]) => {
        const p = productById.get(id)
        if (!p) return []
        const profit = s.revenue - s.cost
        return [{ productId: id, name: p.name, sku: p.sku, categoryId: p.categoryId, image: productImage(p), units: s.units, orders: s.orders, revenue: round2(s.revenue), profit: round2(profit), marginPct: s.revenue ? round2((profit / s.revenue) * 100) : 0 }]
      })
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 15)

    // Acquisition: new customers + new vs returning orders per bucket.
    const starts = bucketStarts(range, granularity)
    const idx = (t: number) => {
      for (let i = starts.length - 1; i >= 0; i--) if (t >= (starts[i] as number)) return i
      return 0
    }
    const acquisition: AcquisitionPoint[] = starts.map((s) => ({ date: new Date(s).toISOString(), newCustomers: 0, newCustomerOrders: 0, returningOrders: 0 }))
    const from = startOfDay(range.from)
    const to = endOfDay(range.to)
    for (const c of db.customers) {
      const t = Date.parse(c.createdAt)
      if (t >= from && t <= to) (acquisition[idx(t)] as AcquisitionPoint).newCustomers += 1
    }
    const firstOrderAt = new Map<string, string>()
    for (const o of db.orders) {
      if (o.status === 'cancelled') continue
      const known = firstOrderAt.get(o.customerId)
      if (!known || o.createdAt < known) firstOrderAt.set(o.customerId, o.createdAt)
    }
    for (const o of current) {
      if (o.status === 'cancelled') continue
      const bucket = acquisition[idx(Date.parse(o.createdAt))] as AcquisitionPoint
      if (firstOrderAt.get(o.customerId) === o.createdAt) bucket.newCustomerOrders += 1
      else bucket.returningOrders += 1
    }

    const countryCounts = new Map<string, number>()
    for (const c of db.customers) if (Date.parse(c.createdAt) <= to) countryCounts.set(c.country, (countryCounts.get(c.country) ?? 0) + 1)
    const countries = [...countryCounts.entries()].map(([country, customers]) => ({ country, customers })).sort((a, b) => b.customers - a.customers).slice(0, 6)

    const data: AnalyticsData = {
      range, previousRange: prev, granularity,
      summary: {
        revenue: kpi(revenueOf(current), revenueOf(before)),
        orders: kpi(current.length, before.length),
        aov: kpi(aov, prevAov),
        units: kpi(unitsOf(current), unitsOf(before)),
        newCustomers: kpi(newCustomersIn(db, range), newCustomersIn(db, prev)),
      },
      trend: buildTrend(db, range, granularity),
      channels,
      categories: revenueByCategory(db, current),
      products,
      acquisition,
      countries,
    }
    return data
  }),
]
