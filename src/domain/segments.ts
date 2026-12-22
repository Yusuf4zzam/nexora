import type { CustomerSegment } from '@/types/domain'

export const CUSTOMER_SEGMENTS: readonly CustomerSegment[] = ['vip', 'loyal', 'new', 'at_risk', 'regular'] as const

interface SegmentInput {
  ordersCount: number
  totalSpent: number
  lastOrderAt: string | null
  createdAt: string
}

const DAY = 86_400_000

/**
 * Customer segmentation rules (evaluated top-down):
 *  - vip      lifetime spend ≥ 2,500 or ≥ 8 orders
 *  - at_risk  2+ orders but nothing in the last 90 days
 *  - loyal    ≥ 4 orders
 *  - new      first order (or signup) within the last 45 days
 *  - regular  everyone else
 */
export function segmentOf(c: SegmentInput, now: number = Date.now()): CustomerSegment {
  if (c.totalSpent >= 2500 || c.ordersCount >= 8) return 'vip'
  const sinceLast = c.lastOrderAt ? (now - new Date(c.lastOrderAt).getTime()) / DAY : Infinity
  if (c.ordersCount >= 2 && sinceLast > 90) return 'at_risk'
  if (c.ordersCount >= 4) return 'loyal'
  const sinceSignup = (now - new Date(c.createdAt).getTime()) / DAY
  if (sinceSignup <= 45) return 'new'
  return 'regular'
}
