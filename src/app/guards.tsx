import { Loader2 } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ErrorState } from '@/components/shared/ErrorState'
import { LogoMark } from '@/components/shared/Logo'
import { defaultLandingPath, can, type Permission } from '@/domain/permissions'
import { useSessionCheck } from '@/features/auth/hooks'
import { useAuthStore } from '@/stores/auth-store'
import { ForbiddenPage } from './ForbiddenPage'

export function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <LogoMark className="size-11" />
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden="true" />
      </div>
    </div>
  )
}

/** Gate for everything behind login. Validates the persisted session once per load. */
export function RequireAuth() {
  const token = useAuthStore((s) => s.token)
  const user = useAuthStore((s) => s.user)
  const location = useLocation()
  const session = useSessionCheck()

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  if (session.isError) return <div className="grid min-h-dvh place-items-center"><ErrorState error={session.error} onRetry={() => void session.refetch()} /></div>
  if (session.isPending || !user) return <Splash />
  return <Outlet />
}

/**
 * Login/forgot-password pages bounce signed-in users to the app — back to the page they
 * originally asked for when RequireAuth sent them here, otherwise to their landing page.
 */
export function PublicOnly() {
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const location = useLocation()
  if (token && user) {
    const from = (location.state as { from?: unknown } | null)?.from
    const safe = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/login') ? from : null
    return <Navigate to={safe ?? defaultLandingPath(user.role)} replace />
  }
  return <Outlet />
}

/**
 * Route-level authorization. The same `can()` rules are enforced again by the
 * mock API, so bypassing the UI (e.g. deep-linking) never grants access.
 */
export function RequirePermission({ permission }: { permission: Permission }) {
  const role = useAuthStore((s) => s.user?.role)
  if (!can(role, permission)) return <ForbiddenPage />
  return <Outlet />
}
