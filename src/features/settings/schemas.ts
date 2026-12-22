import { z } from 'zod'

import { CURRENCIES, TIMEZONES } from '@/domain/store'

export { CURRENCIES, TIMEZONES }

export const generalSettingsSchema = z.object({
  storeName: z.string().trim().min(2, 'validation.nameMin').max(60, 'validation.max60'),
  supportEmail: z.string().trim().min(1, 'validation.required').pipe(z.email('validation.email')),
  currency: z.enum(CURRENCIES),
  timezone: z.enum(TIMEZONES),
  lowStockThreshold: z.number({ error: 'validation.number' }).int('validation.integer').min(0, 'validation.min0').max(1000, 'validation.tooLarge'),
  taxRate: z.number({ error: 'validation.number' }).min(0, 'validation.min0').max(50, 'validation.taxMax'),
})
export type GeneralSettingsValues = z.infer<typeof generalSettingsSchema>

export const notificationPrefsSchema = z.object({
  orderCreated: z.boolean(),
  orderStatus: z.boolean(),
  lowStock: z.boolean(),
  weeklyReport: z.boolean(),
  productUpdates: z.boolean(),
  channelEmail: z.boolean(),
  channelPush: z.boolean(),
})
