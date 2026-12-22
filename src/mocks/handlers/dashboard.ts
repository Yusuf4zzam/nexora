import { RANGE_DAYS, previousRange, rangeForPreset, suggestGranularity, type RangePreset } from '@/domain/date-range'
import { countsAsRevenue } from '@/domain/order-rules'
import type { ActivityView, DashboardData, LowStockItem, TopProduct } from '@/types/api'
import { route } from '../route'
import { kpi, buildTrend, newCustomersIn, ordersIn, revenueByCategory, revenueOf, sessionsIn } from '../analytics-calc'
import { productImage, toOrderView } from '../queries'

export const dashboardHandlers = [
  route('get', '/api/dashboard', { permission: 'dashboard.view' }, ({ url, db }) => {
    const raw = url.searchParams.get('range') as RangePreset | null
    const preset: RangePreset = raw && raw in RANGE_DAYS ? raw : '30d'
    const range = rangeForPreset(preset)
    const prev = previousRange(range.from, range.to)
    const granularity = preset === '12m' ? 'month' : suggestGranularity(range.from, range.to)

    const current = ordersIn(db, range)
    const before = ordersIn(db, prev)
    const sessions = sessionsIn(db, range)
    const prevSessions = sessionsIn(db, prev)
    const conversion = sessions ? (current.length / sessions) * 100 : 0
    const prevConversion = prevSessions ? (before.length / prevSessions) * 100 : 0
    const totalNow = db.customers.length
    const joined = newCustomersIn(db, range)

    // Top sellers by revenue.
    const productById = new Map(db.products.map((p) => [p.id, p]))
    const perProduct = new Map<string, { units: number; revenue: number }>()
    for (const o of current) {
      if (!countsAsRevenue(o.status)) continue
      for (const it of o.items) {
        const s = perProduct.get(it.productId) ?? { units: 0, revenue: 0 }
        s.units += it.quantity
        s.revenue += it.quantity * it.unitPrice
        perProduct.set(it.productId, s)
      }
    }
    const topProducts: TopProduct[] = [...perProduct.entries()]
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 5)
      .flatMap(([id, s]) => {
        const p = productById.get(id)
        return p ? [{ productId: id, name: p.name, categoryId: p.categoryId, units: s.units, revenue: Math.round(s.revenue * 100) / 100, image: productImage(p) }] : []
      })

    const lowStock: LowStockItem[] = db.products
      .filter((p) => p.status === 'active')
      .flatMap((p) =>
        p.variants
          .filter((v) => v.stock <= p.reorderPoint)
          .map((v) => ({ productId: p.id, variantId: v.id, name: p.name, variantName: v.name, sku: v.sku, stock: v.stock, reorderPoint: p.reorderPoint, image: productImage(p) })),
      )
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name))
      .slice(0, 6)

    const usersById = new Map(db.users.map((u) => [u.id, u]))
    const activity: ActivityView[] = db.activity.slice(0, 8).map((a) => {
      const u = a.actorId ? usersById.get(a.actorId) : undefined
      return { ...a, actor: u ? { id: u.id, name: u.name, avatarHue: u.avatarHue } : null }
    })

    const data: DashboardData = {
      range,
      previousRange: prev,
      granularity,
      kpis: {
        revenue: kpi(revenueOf(current), revenueOf(before)),
        orders: kpi(current.length, before.length),
        customers: kpi(totalNow, totalNow - joined),
        conversion: kpi(conversion, prevConversion),
      },
      trend: buildTrend(db, range, granularity),
      categories: revenueByCategory(db, current),
      recentOrders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map((o) => toOrderView(db, o)),
      topProducts,
      lowStock,
      activity,
    }
    return data
  }),
]
