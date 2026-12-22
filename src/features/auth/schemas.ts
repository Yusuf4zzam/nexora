import { z } from 'zod'

/**
 * Validation messages are i18n keys (resolved in the UI with t()). The mock API
 * re-validates with the same schemas, so client and server can never disagree.
 */
export const loginSchema = z.object({
  email: z.string().trim().min(1, 'validation.required').pipe(z.email('validation.email')),
  password: z.string().min(1, 'validation.required'),
})
export type LoginValues = z.infer<typeof loginSchema>

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'validation.required').pipe(z.email('validation.email')),
})
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'validation.nameMin').max(60, 'validation.max60'),
  title: z.string().trim().max(60, 'validation.max60'),
  phone: z
    .string()
    .trim()
    .max(24, 'validation.max24')
    .refine((v) => v === '' || /^\+?[0-9\s-]{7,24}$/.test(v), 'validation.phone'),
})
export type ProfileValues = z.infer<typeof profileSchema>

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'validation.required'),
    newPassword: z
      .string()
      .min(8, 'validation.passwordMin')
      .regex(/[A-Z]/, 'validation.passwordUpper')
      .regex(/[0-9]/, 'validation.passwordNumber'),
    confirmPassword: z.string().min(1, 'validation.required'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'validation.passwordMatch' })
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>
