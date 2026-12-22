import type { ReactNode } from 'react'
import type { Permission } from '@/domain/permissions'
import { usePermission } from '@/hooks/use-permission'

/** Renders children only when the user holds the permission. Server still enforces it. */
export function Can({ permission, children, fallback = null }: { permission: Permission; children: ReactNode; fallback?: ReactNode }) {
  return usePermission(permission) ? <>{children}</> : <>{fallback}</>
}
