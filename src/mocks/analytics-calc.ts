import { DAY_MS, endOfDay, previousRange, startOfDay, toDayKey, type Granularity } from '@/domain/date-range'
import { countsAsRevenue } from '@/domain/order-rules'
import type { CategoryRevenue, DateRange, Kpi, TrendPoint } from '@/types/api'
import type { Order } from '@/types/domain'
import type { Db } from './db'
import { round2 } from './queries'

export function kpi(value: number, previous: number): Kpi {
  return {
    value: round2(value),
    previous: round2(previous),
    changePct: previous === 0 ? null : round2(((value - previous) / previous) * 100),
  }
}

export function ordersIn(db: Db, range: DateRange): Order[] {
  const from = startOfDay(range.from)
  const to = endOfDay(range.to)
  return db.orders.filter((o) => {
    const t = Date.parse(o.createdAt)
    return t >= from && t <= to
  })
}

export const revenueOf = (orders: Order[]) =>
  orders.reduce((s, o) => (countsAsRevenue(o.status) ? s + o.total : s), 0)

export const unitsOf = (orders: Order[]) =>
  orders.reduce((s, o) => (countsAsRevenue(o.status) ? s + o.items.reduce((n, i) => n + i.quantity, 0) : s), 0)

export function sessionsIn(db: Db, range: DateRange): number {
  let total = 0
  for (let t = startOfDay(range.from); t <= endOfDay(range.to); t += DAY_MS) total += db.traffic[toDayKey(t)] ?? 0
  return total
}

export function newCustomersIn(db: Db, range: DateRange): number {
  const from = startOfDay(range.from)
  const to = endOfDay(range.to)
  return db.customers.filter((c) => {
    const t = Date.parse(c.createdAt)
    return t >= from && t <= to
  }).length
}

/** Bucket start timestamps covering the range. */
export function bucketStarts(range: DateRange, granularity: Granularity): number[] {
  const from = startOfDay(range.from)
  const to = endOfDay(range.to)
  const starts: number[] = []
  if (granularity === 'month') {
    const d = new Date(from)
    let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)
    while (t <= to) {
      starts.push(t)
      const n = new Date(t)
      t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)
    }
    return starts
  }
  const step = granularity === 'week' ? 7 * DAY_MS : DAY_MS
  for (let t = from; t <= to; t += step) starts.push(t)
  return starts
}

function bucketIndex(starts: number[], t: number): number {
  for (let i = starts.length - 1; i >= 0; i--) if (t >= (starts[i] as number)) return i
  return 0
}

function bucketSums(orders: Order[], range: DateRange, granularity: Granularity) {
  const starts = bucketStarts(range, granularity)
  const revenue = new Array<number>(starts.length).fill(0)
  const count = new Array<number>(starts.length).fill(0)
  for (const o of orders) {
    const i = bucketIndex(starts, Date.parse(o.createdAt))
    count[i] = (count[i] as number) + 1
    if (countsAsRevenue(o.status)) revenue[i] = (revenue[i] as number) + o.total
  }
  return { starts, revenue, count }
}

/** Revenue/orders per bucket plus the aligned previous-period revenue. */
export function buildTrend(db: Db, range: DateRange, granularity: Granularity): TrendPoint[] {
  const current = bucketSums(ordersIn(db, range), range, granularity)
  const prevRange = previousRange(range.from, range.to)
  const previous = bucketSums(ordersIn(db, prevRange), prevRange, granularity)
  return current.starts.map((start, i) => ({
    date: new Date(start).toISOString(),
    revenue: round2(current.revenue[i] as number),
    orders: current.count[i] as number,
    previousRevenue: round2(previous.revenue[i] ?? 0),
  }))
}

export function revenueByCategory(db: Db, orders: Order[]): CategoryRevenue[] {
  const categoryOf = new Map(db.products.map((p) => [p.id, p.categoryId]))
  const totals = new Map<string, number>()
  for (const o of orders) {
    if (!countsAsRevenue(o.status)) continue
    for (const item of o.items) {
      const cat = categoryOf.get(item.productId)
      if (cat) totals.set(cat, (totals.get(cat) ?? 0) + item.unitPrice * item.quantity)
    }
  }
  const sum = [...totals.values()].reduce((s, v) => s + v, 0) || 1
  return db.categories
    .map((c) => ({ categoryId: c.id, name: c.name, nameAr: c.nameAr, revenue: round2(totals.get(c.id) ?? 0), share: round2(((totals.get(c.id) ?? 0) / sum) * 100) }))
    .filter((c) => c.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue)
}
