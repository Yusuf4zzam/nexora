import { z } from 'zod'

export const inviteSchema = z.object({
  name: z.string().trim().min(2, 'validation.nameMin').max(60, 'validation.max60'),
  email: z.string().trim().min(1, 'validation.required').pipe(z.email('validation.email')),
  role: z.enum(['owner', 'admin', 'manager', 'staff']),
})
export type InviteValues = z.infer<typeof inviteSchema>
