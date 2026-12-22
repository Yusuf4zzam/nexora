import type {
  ActivityEntry,
  CustomerView,
  InventoryMovement,
  MovementType,
  OrderView,
  Product,
  SalesChannel,
  User,
} from './domain'
import type { Granularity } from '@/domain/date-range'
import type { StockStatus } from '@/domain/inventory-rules'

export type { Granularity }

export interface Kpi {
  value: number
  previous: number
  /** Relative change vs the previous period, or null when there is no baseline. */
  changePct: number | null
}

export interface DateRange {
  from: string
  to: string
}

export interface TrendPoint {
  /** ISO timestamp of the bucket start. */
  date: string
  revenue: number
  orders: number
  previousRevenue: number
}

export interface CategoryRevenue {
  categoryId: string
  name: string
  nameAr: string
  revenue: number
  share: number
}

export interface TopProduct {
  productId: string
  name: string
  categoryId: string
  units: number
  revenue: number
  image: string
}

export interface LowStockItem {
  productId: string
  variantId: string
  name: string
  variantName: string
  sku: string
  stock: number
  reorderPoint: number
  image: string
}

export interface ActivityView extends ActivityEntry {
  actor: Pick<User, 'id' | 'name' | 'avatarHue'> | null
}

export interface DashboardData {
  range: DateRange
  previousRange: DateRange
  granularity: Granularity
  kpis: { revenue: Kpi; orders: Kpi; customers: Kpi; conversion: Kpi }
  trend: TrendPoint[]
  categories: CategoryRevenue[]
  recentOrders: OrderView[]
  topProducts: TopProduct[]
  lowStock: LowStockItem[]
  activity: ActivityView[]
}

export interface ChannelPerformance {
  channel: SalesChannel
  revenue: number
  orders: number
}

export interface ProductPerformance {
  productId: string
  name: string
  sku: string
  categoryId: string
  image: string
  units: number
  orders: number
  revenue: number
  profit: number
  marginPct: number
}

export interface AcquisitionPoint {
  date: string
  newCustomers: number
  newCustomerOrders: number
  returningOrders: number
}

export interface AnalyticsData {
  range: DateRange
  previousRange: DateRange
  granularity: Granularity
  summary: { revenue: Kpi; orders: Kpi; aov: Kpi; units: Kpi; newCustomers: Kpi }
  trend: TrendPoint[]
  channels: ChannelPerformance[]
  categories: CategoryRevenue[]
  products: ProductPerformance[]
  acquisition: AcquisitionPoint[]
  countries: { country: string; customers: number }[]
}

export interface InventoryRow {
  productId: string
  variantId: string
  productName: string
  variantName: string
  sku: string
  categoryId: string
  image: string
  stock: number
  reorderPoint: number
  status: StockStatus
  cost: number
  value: number
}

export interface InventorySummary {
  totalUnits: number
  totalSkus: number
  inventoryValue: number
  lowStock: number
  outOfStock: number
}

export interface InventoryOverview {
  summary: InventorySummary
}

export interface MovementView extends InventoryMovement {
  productName: string
  variantName: string
  sku: string
  userName: string | null
}

export type { MovementType }

export interface CustomerDetail {
  customer: CustomerView
  orders: OrderView[]
  spendByMonth: { month: string; spent: number }[]
}

export interface LoginResponse {
  token: string
  user: User
}

export interface ProductView extends Product {
  /** Sum of all variant stock. */
  stock: number
  stockStatus: StockStatus
}
