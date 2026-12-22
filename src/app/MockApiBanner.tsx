import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'

/** Shown when the in-browser mock API (a service worker) could not start, so nothing else would work. */
export function MockApiBanner() {
  const { t } = useTranslation()
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-[100] flex items-start gap-3 border-b border-destructive/30 bg-danger-soft px-4 py-3 text-sm text-destructive">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>
        <strong className="font-semibold">{t('errors.mockApiTitle')}</strong> {t('errors.mockApiBody')}
      </p>
    </div>
  )
}
