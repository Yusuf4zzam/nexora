import { describe, expect, it } from 'vitest'
import {
  ORDER_STATUSES,
  canTransition,
  countsAsRevenue,
  isOpenOrder,
  nextStatuses,
  paymentAfterTransition,
  restocksOnTransition,
} from './order-rules'

describe('order status transitions', () => {
  it('walks the happy path pending → processing → shipped → delivered', () => {
    expect(canTransition('pending', 'processing')).toBe(true)
    expect(canTransition('processing', 'shipped')).toBe(true)
    expect(canTransition('shipped', 'delivered')).toBe(true)
  })

  it('does not allow skipping steps or going backwards', () => {
    expect(canTransition('pending', 'shipped')).toBe(false)
    expect(canTransition('pending', 'delivered')).toBe(false)
    expect(canTransition('shipped', 'processing')).toBe(false)
    expect(canTransition('delivered', 'pending')).toBe(false)
  })

  it('only allows cancelling before shipment', () => {
    expect(canTransition('pending', 'cancelled')).toBe(true)
    expect(canTransition('processing', 'cancelled')).toBe(true)
    expect(canTransition('shipped', 'cancelled')).toBe(false)
    expect(canTransition('delivered', 'cancelled')).toBe(false)
  })

  it('only allows refunding delivered orders', () => {
    expect(canTransition('delivered', 'refunded')).toBe(true)
    expect(canTransition('shipped', 'refunded')).toBe(false)
  })

  it('treats cancelled and refunded as terminal', () => {
    expect(nextStatuses('cancelled')).toEqual([])
    expect(nextStatuses('refunded')).toEqual([])
  })

  it('never lets an order transition to itself', () => {
    for (const s of ORDER_STATUSES) expect(canTransition(s, s)).toBe(false)
  })
})

describe('side effects', () => {
  it('restocks only when cancelling', () => {
    expect(restocksOnTransition('cancelled')).toBe(true)
    for (const s of ORDER_STATUSES.filter((x) => x !== 'cancelled')) expect(restocksOnTransition(s)).toBe(false)
  })

  it('refunds payment when cancelling or refunding a paid order', () => {
    expect(paymentAfterTransition('paid', 'cancelled')).toBe('refunded')
    expect(paymentAfterTransition('paid', 'refunded')).toBe('refunded')
  })

  it('marks a pending payment as paid on delivery and leaves others untouched', () => {
    expect(paymentAfterTransition('pending', 'delivered')).toBe('paid')
    expect(paymentAfterTransition('pending', 'cancelled')).toBe('pending')
    expect(paymentAfterTransition('failed', 'delivered')).toBe('failed')
    expect(paymentAfterTransition('paid', 'shipped')).toBe('paid')
  })

  it('classifies open orders and revenue', () => {
    expect(isOpenOrder('processing')).toBe(true)
    expect(isOpenOrder('delivered')).toBe(false)
    expect(countsAsRevenue('delivered')).toBe(true)
    expect(countsAsRevenue('cancelled')).toBe(false)
    expect(countsAsRevenue('refunded')).toBe(false)
  })
})
