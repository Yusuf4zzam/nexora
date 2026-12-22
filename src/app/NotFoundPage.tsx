import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="grid min-h-[55vh] place-items-center">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
          <Compass className="size-6" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-primary tabular">404</p>
        <h1 className="mt-1 text-xl font-semibold">{t('errors.notFoundTitle')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('errors.notFoundDescription')}</p>
        <Button asChild className="mt-6">
          <Link to="/">{t('common.goHome')}</Link>
        </Button>
      </div>
    </div>
  )
}
