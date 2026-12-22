import type { Role } from '@/types/domain'

/** Public demo credentials — this app has no real backend or real users. */
export const DEMO_PASSWORD = 'Nexora123!'

export const DEMO_ACCOUNTS: { role: Role; email: string }[] = [
  { role: 'owner', email: 'owner@nexora.demo' },
  { role: 'admin', email: 'admin@nexora.demo' },
  { role: 'manager', email: 'manager@nexora.demo' },
  { role: 'staff', email: 'staff@nexora.demo' },
]
