import { useTranslation } from 'react-i18next'
import type { Blocker } from 'react-router-dom'
import { ConfirmDialog } from './ConfirmDialog'

/** Confirmation shown when the user tries to leave a form that has unsaved edits. */
export function UnsavedChangesDialog({ blocker }: { blocker: Blocker }) {
  const { t } = useTranslation()
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        if (!open && blocker.state === 'blocked') blocker.reset()
      }}
      title={t('common.unsaved.title')}
      description={t('common.unsaved.body')}
      confirmLabel={t('common.unsaved.discard')}
      destructive
      onConfirm={() => {
        if (blocker.state === 'blocked') blocker.proceed()
      }}
    />
  )
}
