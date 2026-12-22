import { stockStatus } from '@/domain/inventory-rules'
import { productFormSchema } from '@/features/products/schemas'
import type { ProductView } from '@/types/api'
import type { Product, ProductVariant } from '@/types/domain'
import { newId, type Db } from '../db'
import { created, parseBody, route } from '../route'
import { compareValues, HttpError, intParam, logActivity, matches, paginate, save } from '../utils'
import { findProduct, productStock } from '../queries'

function toView(p: Product): ProductView {
  const stock = productStock(p)
  // A product is "low" when any variant needs attention, "out" only when nothing is left.
  const anyLow = p.variants.some((v) => stockStatus(v.stock, p.reorderPoint) !== 'in_stock')
  const status = stock === 0 ? 'out' : anyLow ? 'low' : 'in_stock'
  return { ...p, stock, stockStatus: status }
}

/** Reject a SKU already used by a variant of another product. */
function assertSkusFree(db: Db, variants: { sku: string }[], ownProductId: string | null) {
  const taken = new Set(
    db.products.filter((p) => p.id !== ownProductId).flatMap((p) => p.variants.map((v) => v.sku.toLowerCase())),
  )
  const details: Record<string, string> = {}
  variants.forEach((v, i) => {
    if (taken.has(v.sku.toLowerCase())) details[`variants.${i}.sku`] = 'validation.skuTaken'
  })
  if (Object.keys(details).length) throw new HttpError(409, 'conflict', 'Some SKUs are already in use.', details)
}

type SortKey = 'name' | 'price' | 'stock' | 'updatedAt' | 'createdAt'

export const productHandlers = [
  route('get', '/api/categories', { permission: 'products.view' }, ({ db }) => ({ data: db.categories })),

  route('get', '/api/products', { permission: 'products.view' }, ({ url, db }) => {
    const q = url.searchParams.get('q')?.trim() ?? ''
    const category = url.searchParams.get('category')
    const status = url.searchParams.get('status')
    const stock = url.searchParams.get('stock')
    const sort = (url.searchParams.get('sort') ?? 'updatedAt') as SortKey
    const dir = url.searchParams.get('dir') === 'asc' ? 'asc' : 'desc'

    const views = db.products
      .map(toView)
      .filter((p) => {
        if (category && category !== 'all' && p.categoryId !== category) return false
        if (status && status !== 'all' && p.status !== status) return false
        if (stock && stock !== 'all' && p.stockStatus !== stock) return false
        if (q && !matches(p.name, q) && !matches(p.sku, q) && !p.variants.some((v) => matches(v.sku, q))) return false
        return true
      })
      .sort((a, b) => {
        const pick = (p: ProductView): string | number => (sort === 'name' ? p.name : sort === 'price' ? p.price : sort === 'stock' ? p.stock : sort === 'createdAt' ? p.createdAt : p.updatedAt)
        return compareValues(pick(a), pick(b), dir)
      })
    return paginate(views, intParam(url, 'page', 1), intParam(url, 'pageSize', 12, 1, 100))
  }),

  route<{ id: string }>('get', '/api/products/:id', { permission: 'products.view' }, ({ params, db }) => ({
    data: toView(findProduct(db, params.id)),
  })),

  route('post', '/api/products', { permission: 'products.create' }, async ({ request, db, user }) => {
    const values = await parseBody(request, productFormSchema)
    assertSkusFree(db, values.variants, null)
    const now = new Date().toISOString()
    const variants: ProductVariant[] = values.variants.map((v) => ({
      id: newId('var'), sku: v.sku, name: v.name, options: v.options ?? {}, price: v.price, stock: v.stock,
    }))
    const product: Product = {
      id: newId('prd'),
      name: values.name,
      sku: variants[0]!.sku,
      description: values.description,
      categoryId: values.categoryId,
      status: values.status,
      price: values.price,
      compareAtPrice: values.compareAtPrice,
      cost: values.cost,
      images: values.images.length ? values.images : [`gen:${db.categories.find((c) => c.id === values.categoryId)?.hue ?? 185}:package`],
      tags: [],
      variants,
      reorderPoint: values.reorderPoint,
      createdAt: now,
      updatedAt: now,
    }
    db.products.unshift(product)
    for (const v of variants) {
      if (v.stock > 0) {
        db.movements.push({ id: newId('mov'), productId: product.id, variantId: v.id, type: 'initial', quantity: v.stock, balanceAfter: v.stock, reason: 'Opening stock', orderId: null, userId: user.id, createdAt: now })
      }
    }
    logActivity('product_created', user, product.name)
    save()
    return created({ data: toView(product) })
  }),

  route<{ id: string }>('put', '/api/products/:id', { permission: 'products.edit' }, async ({ params, request, db, user }) => {
    const values = await parseBody(request, productFormSchema)
    const product = findProduct(db, params.id)
    assertSkusFree(db, values.variants, product.id)
    const now = new Date().toISOString()
    const existing = new Map(product.variants.map((v) => [v.id, v]))

    const variants = values.variants.map((v): ProductVariant => {
      const prev = v.id ? existing.get(v.id) : undefined
      const id = prev?.id ?? newId('var')
      if (!prev && v.stock > 0) {
        db.movements.push({ id: newId('mov'), productId: product.id, variantId: id, type: 'initial', quantity: v.stock, balanceAfter: v.stock, reason: 'Opening stock', orderId: null, userId: user.id, createdAt: now })
      } else if (prev && prev.stock !== v.stock) {
        db.movements.push({ id: newId('mov'), productId: product.id, variantId: id, type: 'adjustment', quantity: v.stock - prev.stock, balanceAfter: v.stock, reason: 'Edited in product form', orderId: null, userId: user.id, createdAt: now })
      }
      return { id, sku: v.sku, name: v.name, options: v.options ?? prev?.options ?? {}, price: v.price, stock: v.stock }
    })

    Object.assign(product, {
      name: values.name,
      description: values.description,
      categoryId: values.categoryId,
      status: values.status,
      price: values.price,
      compareAtPrice: values.compareAtPrice,
      cost: values.cost,
      reorderPoint: values.reorderPoint,
      images: values.images.length ? values.images : product.images.filter((i) => i.startsWith('gen:')).slice(0, 1),
      variants,
      sku: variants[0]!.sku,
      updatedAt: now,
    })
    logActivity('product_updated', user, product.name)
    save()
    return { data: toView(product) }
  }),

  route<{ id: string }>('delete', '/api/products/:id', { permission: 'products.delete' }, ({ params, db, user }) => {
    const product = findProduct(db, params.id)
    db.products = db.products.filter((p) => p.id !== product.id)
    db.movements = db.movements.filter((m) => m.productId !== product.id)
    logActivity('product_deleted', user, product.name)
    save()
    return undefined
  }),
]
