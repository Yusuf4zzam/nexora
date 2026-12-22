export type StockStatus = 'in_stock' | 'low' | 'out'

/** One definition of "low stock" for the dashboard, inventory page and notifications. */
export function stockStatus(stock: number, reorderPoint: number): StockStatus {
  if (stock <= 0) return 'out'
  if (stock <= reorderPoint) return 'low'
  return 'in_stock'
}
