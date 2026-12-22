import { z } from 'zod'

export const ADJUSTMENT_MODES = ['add', 'remove', 'set'] as const
export const ADJUSTMENT_REASONS = ['restock', 'cycle_count', 'damaged', 'returned', 'other'] as const

export const adjustStockSchema = z
  .object({
    variantId: z.string().min(1, 'validation.required'),
    mode: z.enum(ADJUSTMENT_MODES),
    quantity: z
      .number({ error: 'validation.number' })
      .int('validation.integer')
      .min(0, 'validation.min0')
      .max(100_000, 'validation.tooLarge'),
    reason: z.enum(ADJUSTMENT_REASONS),
    note: z.string().trim().max(160, 'validation.max160'),
  })
  .superRefine((v, ctx) => {
    if (v.mode !== 'set' && v.quantity < 1) {
      ctx.addIssue({ code: 'custom', path: ['quantity'], message: 'validation.quantityMin' })
    }
  })

export type AdjustStockValues = z.infer<typeof adjustStockSchema>
