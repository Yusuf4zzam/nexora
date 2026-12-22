import type { ProductFormValues } from './schemas'

export function emptyProduct(categoryId: string, reorderPoint: number): ProductFormValues {
  return {
    name: '', description: '', categoryId, status: 'draft', price: 0, compareAtPrice: null, cost: 0, reorderPoint, images: [],
    variants: [{ name: 'Default', sku: '', price: 0, stock: 0, options: {} }],
  }
}
