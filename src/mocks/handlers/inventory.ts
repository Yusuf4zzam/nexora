import { stockStatus } from '@/domain/inventory-rules'
import { adjustStockSchema } from '@/features/inventory/schemas'
import type { InventoryRow, InventorySummary, MovementView } from '@/types/api'
import type { MovementType } from '@/types/domain'
import { newId } from '../db'
import { created, parseBody, route } from '../route'
import { compareValues, HttpError, intParam, logActivity, matches, paginate, save } from '../utils'
import { productImage } from '../queries'

const REASON_LABEL = {
  restock: 'Restock',
  cycle_count: 'Cycle count correction',
  damaged: 'Damaged / written off',
  returned: 'Customer return',
  other: 'Manual adjustment',
} as const

const REASON_TYPE: Record<keyof typeof REASON_LABEL, MovementType> = {
  restock: 'restock',
  cycle_count: 'adjustment',
  damaged: 'damage',
  returned: 'return',
  other: 'adjustment',
}

export const inventoryHandlers = [
  route('get', '/api/inventory', { permission: 'inventory.view' }, ({ url, db }) => {
    const q = url.searchParams.get('q')?.trim() ?? ''
    const status = url.searchParams.get('status') ?? 'all'
    const category = url.searchParams.get('category') ?? 'all'
    const sort = url.searchParams.get('sort') ?? 'stock'
    const dir = url.searchParams.get('dir') === 'desc' ? 'desc' : 'asc'

    const all: InventoryRow[] = db.products
      .filter((p) => p.status !== 'archived')
      .flatMap((p) =>
        p.variants.map((v) => ({
          productId: p.id, variantId: v.id, productName: p.name, variantName: v.name, sku: v.sku,
          categoryId: p.categoryId, image: productImage(p), stock: v.stock, reorderPoint: p.reorderPoint,
          status: stockStatus(v.stock, p.reorderPoint), cost: p.cost, value: Math.round(v.stock * p.cost * 100) / 100,
        })),
      )

    const summary: InventorySummary = {
      totalUnits: all.reduce((s, r) => s + r.stock, 0),
      totalSkus: all.length,
      inventoryValue: Math.round(all.reduce((s, r) => s + r.value, 0) * 100) / 100,
      lowStock: all.filter((r) => r.status === 'low').length,
      outOfStock: all.filter((r) => r.status === 'out').length,
    }

    const rows = all
      .filter((r) => (status === 'all' ? true : r.status === status))
      .filter((r) => category === 'all' || r.categoryId === category)
      .filter((r) => !q || matches(r.productName, q) || matches(r.sku, q) || matches(r.variantName, q))
      .sort((a, b) => {
        const key = sort === 'name' ? a.productName.localeCompare(b.productName) * (dir === 'asc' ? 1 : -1) : compareValues(sort === 'value' ? a.value : a.stock, sort === 'value' ? b.value : b.stock, dir)
        return key || a.productName.localeCompare(b.productName)
      })
    return { ...paginate(rows, intParam(url, 'page', 1), intParam(url, 'pageSize', 10, 1, 100)), summary }
  }),

  route('get', '/api/inventory/movements', { permission: 'inventory.view' }, ({ url, db }) => {
    const type = url.searchParams.get('type') ?? 'all'
    const q = url.searchParams.get('q')?.trim() ?? ''
    const variantId = url.searchParams.get('variantId')
    const products = new Map(db.products.map((p) => [p.id, p]))
    const users = new Map(db.users.map((u) => [u.id, u.name]))

    const views: MovementView[] = []
    for (let i = db.movements.length - 1; i >= 0; i--) {
      const m = db.movements[i]!
      if (type !== 'all' && m.type !== type) continue
      if (variantId && m.variantId !== variantId) continue
      const product = products.get(m.productId)
      const variant = product?.variants.find((v) => v.id === m.variantId)
      if (!product || !variant) continue
      if (q && !matches(product.name, q) && !matches(variant.sku, q) && !matches(m.reason, q)) continue
      views.push({ ...m, productName: product.name, variantName: variant.name, sku: variant.sku, userName: m.userId ? users.get(m.userId) ?? null : null })
    }
    views.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return paginate(views, intParam(url, 'page', 1), intParam(url, 'pageSize', 10, 1, 100))
  }),

  route('post', '/api/inventory/adjust', { permission: 'inventory.adjust' }, async ({ request, db, user }) => {
    const values = await parseBody(request, adjustStockSchema)
    let found: { productName: string; reorder: number; variant: (typeof db.products)[number]['variants'][number]; productId: string } | null = null
    for (const p of db.products) {
      const v = p.variants.find((x) => x.id === values.variantId)
      if (v) found = { productName: p.name, reorder: p.reorderPoint, variant: v, productId: p.id }
    }
    if (!found) throw new HttpError(404, 'not_found', 'Variant was not found.')

    const { variant } = found
    const delta = values.mode === 'add' ? values.quantity : values.mode === 'remove' ? -values.quantity : values.quantity - variant.stock
    if (variant.stock + delta < 0) {
      throw new HttpError(422, 'validation_error', 'Some fields are invalid.', { quantity: 'validation.insufficientStock' })
    }
    if (delta === 0) throw new HttpError(422, 'validation_error', 'Some fields are invalid.', { quantity: 'validation.noChange' })

    variant.stock += delta
    // Stock leaving the building is never a "restock" or "return", whatever reason the user picked first.
    const reasonType = REASON_TYPE[values.reason]
    const type: MovementType = delta < 0 && (reasonType === 'restock' || reasonType === 'return') ? 'adjustment' : reasonType
    const movement = {
      id: newId('mov'), productId: found.productId, variantId: variant.id, type,
      quantity: delta, balanceAfter: variant.stock, reason: values.note || REASON_LABEL[values.reason],
      orderId: null, userId: user.id, createdAt: new Date().toISOString(),
    }
    db.movements.push(movement)
    logActivity('stock_adjusted', user, found.productName, `${delta > 0 ? '+' : ''}${delta}`)

    const after = stockStatus(variant.stock, found.reorder)
    if (after !== 'in_stock') {
      db.notifications.unshift({
        id: newId('ntf'), kind: after === 'out' ? 'out_of_stock' : 'low_stock',
        title: after === 'out' ? `${found.productName} is out of stock` : `Low stock: ${found.productName}`,
        body: `Variant ${variant.name} (${variant.sku}) now has ${variant.stock} units.`,
        href: '/inventory', read: false, createdAt: movement.createdAt,
      })
    }
    save()
    return created({ data: movement })
  }),
]
