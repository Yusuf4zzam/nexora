import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { defaultLandingPath } from '@/domain/permissions'
import { useAuthStore } from '@/stores/auth-store'

export function ForbiddenPage() {
  const { t } = useTranslation()
  const role = useAuthStore((s) => s.user?.role)
  return (
    <div className="grid min-h-[55vh] place-items-center" role="alert">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-warning-soft text-warning">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-semibold">{t('errors.forbiddenTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('errors.forbiddenDescription')}</p>
        <Button asChild className="mt-6">
          <Link to={role ? defaultLandingPath(role) : '/login'}>{t('common.goHome')}</Link>
        </Button>
      </div>
    </div>
  )
}
