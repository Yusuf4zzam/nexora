/** Shared domain types — the contract between the UI and the (mock) API. */
import type { Currency, Timezone } from '@/domain/store'

export type Role = 'owner' | 'admin' | 'manager' | 'staff'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  title: string
  phone: string
  status: 'active' | 'invited' | 'suspended'
  avatarHue: number
  lastActiveAt: string
  createdAt: string
}

export interface Category {
  id: string
  name: string
  nameAr: string
  hue: number
}

export interface ProductVariant {
  id: string
  sku: string
  name: string
  options: Record<string, string>
  price: number
  stock: number
}

export type ProductStatus = 'active' | 'draft' | 'archived'

export interface Product {
  id: string
  name: string
  sku: string
  description: string
  categoryId: string
  status: ProductStatus
  price: number
  compareAtPrice: number | null
  cost: number
  /** `gen:<hue>:<glyph>` placeholders or `data:` URLs for uploaded images. */
  images: string[]
  tags: string[]
  variants: ProductVariant[]
  reorderPoint: number
  createdAt: string
  updatedAt: string
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded'
export type PaymentStatus = 'paid' | 'pending' | 'refunded' | 'failed'
export type PaymentMethod = 'card' | 'paypal' | 'bank_transfer' | 'cash_on_delivery'
export type SalesChannel = 'web' | 'mobile' | 'marketplace' | 'pos'

export interface OrderItem {
  productId: string
  variantId: string
  name: string
  variantName: string
  sku: string
  quantity: number
  unitPrice: number
}

export interface OrderTimelineEntry {
  status: OrderStatus
  at: string
  by: string | null
}

export interface Address {
  line1: string
  city: string
  country: string
}

export interface Order {
  id: string
  number: string
  customerId: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: PaymentMethod
  channel: SalesChannel
  items: OrderItem[]
  subtotal: number
  shipping: number
  tax: number
  discount: number
  total: number
  shippingAddress: Address
  note: string
  timeline: OrderTimelineEntry[]
  createdAt: string
  updatedAt: string
}

/** Order as returned by list/detail endpoints, joined with its customer. */
export interface OrderView extends Order {
  customer: Pick<Customer, 'id' | 'name' | 'email'>
  /** Display names for the users referenced by the timeline. */
  actorNames: Record<string, string>
}

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  country: string
  city: string
  marketingOptIn: boolean
  notes: string
  createdAt: string
}

export type CustomerSegment = 'vip' | 'loyal' | 'new' | 'at_risk' | 'regular'

/** Customer with figures derived from their orders. */
export interface CustomerView extends Customer {
  ordersCount: number
  totalSpent: number
  averageOrderValue: number
  lastOrderAt: string | null
  segment: CustomerSegment
}

export type MovementType = 'initial' | 'sale' | 'restock' | 'adjustment' | 'return' | 'damage'

export interface InventoryMovement {
  id: string
  productId: string
  variantId: string
  type: MovementType
  /** Signed change in units. */
  quantity: number
  balanceAfter: number
  reason: string
  orderId: string | null
  userId: string | null
  createdAt: string
}

export type ActivityType =
  | 'order_status'
  | 'product_created'
  | 'product_updated'
  | 'product_deleted'
  | 'stock_adjusted'
  | 'team_invited'
  | 'team_role_changed'
  | 'team_removed'
  | 'settings_updated'

export interface ActivityEntry {
  id: string
  type: ActivityType
  actorId: string | null
  /** Display subject, e.g. order number or product name. */
  subject: string
  /** Optional extra, e.g. the new status. */
  detail: string
  createdAt: string
}

export type NotificationKind = 'low_stock' | 'out_of_stock' | 'order' | 'team' | 'system'

export interface AppNotification {
  id: string
  kind: NotificationKind
  title: string
  body: string
  href: string | null
  read: boolean
  createdAt: string
}

export interface NotificationPrefs {
  orderCreated: boolean
  orderStatus: boolean
  lowStock: boolean
  weeklyReport: boolean
  productUpdates: boolean
  channelEmail: boolean
  channelPush: boolean
}

export interface StoreSettings {
  storeName: string
  supportEmail: string
  currency: Currency
  timezone: Timezone
  lowStockThreshold: number
  taxRate: number
}

// ---------- API envelopes ----------

export interface PageMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface Paginated<T> {
  data: T[]
  meta: PageMeta
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    details?: Record<string, string>
  }
}
