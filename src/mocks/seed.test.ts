import { describe, expect, it } from 'vitest'
import { stockStatus } from '@/domain/inventory-rules'
import { buildSeed } from './seed'

describe('seed data integrity', () => {
  const seed = buildSeed(Date.parse('2026-12-22T12:00:00Z'))

  it('is deterministic for the same clock', () => {
    const again = buildSeed(Date.parse('2026-12-22T12:00:00Z'))
    expect(again.orders.map((o) => o.total)).toEqual(seed.orders.map((o) => o.total))
  })

  it('has consistent order totals', () => {
    for (const o of seed.orders) {
      const subtotal = o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
      expect(Math.abs(o.subtotal - subtotal)).toBeLessThan(0.02)
      expect(Math.abs(o.total - (o.subtotal - o.discount + o.shipping + o.tax))).toBeLessThan(0.02)
    }
  })

  it('references only existing customers, products and variants', () => {
    const customers = new Set(seed.customers.map((c) => c.id))
    const variants = new Set(seed.products.flatMap((p) => p.variants.map((v) => v.id)))
    for (const o of seed.orders) {
      expect(customers.has(o.customerId)).toBe(true)
      for (const item of o.items) expect(variants.has(item.variantId)).toBe(true)
    }
  })

  it('movement history reconciles with the current stock of every variant', () => {
    for (const product of seed.products) {
      for (const variant of product.variants) {
        const history = seed.movements.filter((m) => m.variantId === variant.id)
        const sum = history.reduce((s, m) => s + m.quantity, 0)
        expect(sum, `${variant.sku}`).toBe(variant.stock)
        let running = 0
        for (const m of history) {
          running += m.quantity
          expect(running, `${variant.sku} balance`).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  it('contains a healthy mix of stock states', () => {
    const statuses = seed.products.flatMap((p) => p.variants.map((v) => stockStatus(v.stock, p.reorderPoint)))
    expect(statuses).toContain('out')
    expect(statuses).toContain('low')
    expect(statuses).toContain('in_stock')
  })

  it('has all four roles on the team', () => {
    expect(new Set(seed.users.map((u) => u.role))).toEqual(new Set(['owner', 'admin', 'manager', 'staff']))
  })
})
