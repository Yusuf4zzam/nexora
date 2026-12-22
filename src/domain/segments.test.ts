import { describe, expect, it } from 'vitest'
import { segmentOf } from './segments'

const NOW = Date.parse('2026-12-22T12:00:00Z')
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString()
const base = { ordersCount: 1, totalSpent: 100, lastOrderAt: daysAgo(10), createdAt: daysAgo(200) }

describe('segmentOf()', () => {
  it('flags big spenders and frequent buyers as VIP', () => {
    expect(segmentOf({ ...base, totalSpent: 2500 }, NOW)).toBe('vip')
    expect(segmentOf({ ...base, ordersCount: 8 }, NOW)).toBe('vip')
    expect(segmentOf({ ...base, totalSpent: 2499, ordersCount: 7 }, NOW)).not.toBe('vip')
  })

  it('marks repeat customers who went quiet for 90+ days as at risk', () => {
    expect(segmentOf({ ...base, ordersCount: 3, lastOrderAt: daysAgo(120) }, NOW)).toBe('at_risk')
    expect(segmentOf({ ...base, ordersCount: 3, lastOrderAt: daysAgo(89) }, NOW)).not.toBe('at_risk')
  })

  it('does not call one-time buyers at risk', () => {
    expect(segmentOf({ ...base, ordersCount: 1, lastOrderAt: daysAgo(300) }, NOW)).toBe('regular')
  })

  it('calls active customers with 4+ orders loyal', () => {
    expect(segmentOf({ ...base, ordersCount: 4 }, NOW)).toBe('loyal')
  })

  it('treats recent sign-ups as new', () => {
    expect(segmentOf({ ...base, createdAt: daysAgo(10) }, NOW)).toBe('new')
    expect(segmentOf({ ...base, createdAt: daysAgo(45) }, NOW)).toBe('new')
    expect(segmentOf({ ...base, createdAt: daysAgo(46) }, NOW)).toBe('regular')
  })

  it('prioritises VIP over at-risk', () => {
    expect(segmentOf({ ...base, ordersCount: 9, lastOrderAt: daysAgo(400) }, NOW)).toBe('vip')
  })

  it('handles customers who never ordered', () => {
    expect(segmentOf({ ordersCount: 0, totalSpent: 0, lastOrderAt: null, createdAt: daysAgo(5) }, NOW)).toBe('new')
    expect(segmentOf({ ordersCount: 0, totalSpent: 0, lastOrderAt: null, createdAt: daysAgo(500) }, NOW)).toBe('regular')
  })
})
