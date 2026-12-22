import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'

interface ErrorStateProps {
  error?: unknown
  onRetry?: () => void
  title?: string
  className?: string
}

/** Inline failure state with retry — used instead of a blank page or a lone toast. */
export function ErrorState({ error, onRetry, title, className }: ErrorStateProps) {
  const { t } = useTranslation()
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-danger-soft text-destructive">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold">{title ?? t('common.errorTitle')}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{error ? getErrorMessage(error, t) : t('common.errorDescription')}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw /> {t('common.retry')}
        </Button>
      )}
    </div>
  )
}
