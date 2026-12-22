import { can, type Permission } from '@/domain/permissions'
import { useAuthStore } from '@/stores/auth-store'

export function useRole() {
  return useAuthStore((s) => s.user?.role ?? null)
}

/** Whether the signed-in user holds a permission. Rules live in `domain/permissions`. */
export function usePermission(permission: Permission): boolean {
  const role = useRole()
  return can(role, permission)
}
