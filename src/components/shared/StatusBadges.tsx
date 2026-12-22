import { useTranslation } from 'react-i18next'
import type { StockStatus } from '@/domain/inventory-rules'
import type { CustomerSegment, OrderStatus, PaymentStatus, ProductStatus, Role, User } from '@/types/domain'
import { Pill, type Tone } from './Pill'

const ORDER_TONE: Record<OrderStatus, Tone> = {
  pending: 'warning',
  processing: 'info',
  shipped: 'primary',
  delivered: 'success',
  cancelled: 'neutral',
  refunded: 'danger',
}
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useTranslation()
  return <Pill tone={ORDER_TONE[status]}>{t(`orders.status.${status}`)}</Pill>
}

const PAYMENT_TONE: Record<PaymentStatus, Tone> = { paid: 'success', pending: 'warning', refunded: 'neutral', failed: 'danger' }
export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation()
  return <Pill tone={PAYMENT_TONE[status]}>{t(`orders.payment.${status}`)}</Pill>
}

const STOCK_TONE: Record<StockStatus, Tone> = { in_stock: 'success', low: 'warning', out: 'danger' }
export function StockBadge({ status }: { status: StockStatus }) {
  const { t } = useTranslation()
  return <Pill tone={STOCK_TONE[status]}>{t(`inventory.status.${status}`)}</Pill>
}

const PRODUCT_TONE: Record<ProductStatus, Tone> = { active: 'success', draft: 'neutral', archived: 'neutral' }
export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  const { t } = useTranslation()
  return <Pill tone={PRODUCT_TONE[status]}>{t(`products.status.${status}`)}</Pill>
}

const SEGMENT_TONE: Record<CustomerSegment, Tone> = { vip: 'primary', loyal: 'success', new: 'info', at_risk: 'warning', regular: 'neutral' }
export function SegmentBadge({ segment }: { segment: CustomerSegment }) {
  const { t } = useTranslation()
  return <Pill tone={SEGMENT_TONE[segment]}>{t(`customers.segment.${segment}`)}</Pill>
}

const ROLE_TONE: Record<Role, Tone> = { owner: 'primary', admin: 'info', manager: 'success', staff: 'neutral' }
export function RoleBadge({ role }: { role: Role }) {
  const { t } = useTranslation()
  return <Pill tone={ROLE_TONE[role]} dot={false}>{t(`team.roles.${role}`)}</Pill>
}

const MEMBER_TONE: Record<User['status'], Tone> = { active: 'success', invited: 'warning', suspended: 'danger' }
export function MemberStatusBadge({ status }: { status: User['status'] }) {
  const { t } = useTranslation()
  return <Pill tone={MEMBER_TONE[status]}>{t(`team.status.${status}`)}</Pill>
}
