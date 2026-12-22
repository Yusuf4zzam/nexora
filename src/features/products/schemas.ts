import { z } from 'zod'

const money = (max = 1_000_000) =>
  z.number({ error: 'validation.number' }).min(0, 'validation.min0').max(max, 'validation.tooLarge')

export const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'validation.required').max(60, 'validation.max60'),
  sku: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .max(48, 'validation.max48')
    .regex(/^[A-Za-z0-9_-]+$/, 'validation.sku'),
  price: money().refine((v) => v > 0, 'validation.priceMin'),
  stock: z.number({ error: 'validation.number' }).int('validation.integer').min(0, 'validation.min0').max(1_000_000, 'validation.tooLarge'),
  options: z.record(z.string(), z.string()).optional(),
})

export const productFormSchema = z
  .object({
    name: z.string().trim().min(2, 'validation.nameMin').max(80, 'validation.max80'),
    description: z.string().trim().max(1000, 'validation.max1000'),
    categoryId: z.string().min(1, 'validation.required'),
    status: z.enum(['active', 'draft', 'archived']),
    price: money().refine((v) => v > 0, 'validation.priceMin'),
    compareAtPrice: money().nullable(),
    cost: money(),
    reorderPoint: z.number({ error: 'validation.number' }).int('validation.integer').min(0, 'validation.min0').max(10_000, 'validation.tooLarge'),
    images: z.array(z.string()).max(6, 'validation.maxImages'),
    variants: z.array(variantSchema).min(1, 'validation.variantMin').max(24, 'validation.variantMax'),
  })
  .superRefine((value, ctx) => {
    if (value.compareAtPrice !== null && value.compareAtPrice <= value.price) {
      ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: 'validation.compareAbovePrice' })
    }
    const seen = new Map<string, number>()
    value.variants.forEach((variant, index) => {
      const key = variant.sku.toLowerCase()
      if (seen.has(key)) {
        ctx.addIssue({ code: 'custom', path: ['variants', index, 'sku'], message: 'validation.skuDuplicate' })
      }
      seen.set(key, index)
    })
  })

export type ProductFormValues = z.infer<typeof productFormSchema>
