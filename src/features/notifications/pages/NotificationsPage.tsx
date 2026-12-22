import { BellOff, CheckCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { NOTIFICATION_ICONS } from '@/components/layout/notification-icons'
import { EmptyState } from '@/components/shared/EmptyState'
import { ErrorState } from '@/components/shared/ErrorState'
import { PageHeader } from '@/components/shared/PageHeader'
import { ToggleGroup } from '@/components/shared/ToggleGroup'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useFormatters } from '@/hooks/use-formatters'
import { cn } from '@/lib/utils'
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '../queries'

export function NotificationsPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const { data, isLoading, error, refetch } = useNotifications()
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()
  const items = (data?.data ?? []).filter((n) => filter === 'all' || !n.read)

  return (
    <>
      <PageHeader
        title={t('notifications.title')}
        description={t('notifications.description')}
        actions={
          <>
            <ToggleGroup value={filter} onChange={setFilter} label={t('notifications.title')} options={[{ value: 'all', label: t('notifications.filterAll') }, { value: 'unread', label: t('notifications.filterUnread') }]} />
            <Button variant="outline" size="sm" disabled={!data?.unread || markAll.isPending} onClick={() => markAll.mutate()}><CheckCheck /> {t('notifications.markAllRead')}</Button>
          </>
        }
      />
      <div className="surface divide-y overflow-hidden">
        {isLoading && Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="m-4 h-12" />)}
        {error && !data && <ErrorState error={error} onRetry={() => void refetch()} />}
        {data && items.length === 0 && <EmptyState icon={BellOff} title={filter === 'unread' ? t('notifications.emptyUnread') : t('notifications.empty')} />}
        {items.map((n) => {
          const meta = NOTIFICATION_ICONS[n.kind]
          return (
            <div key={n.id} className={cn('flex items-start gap-4 p-4', !n.read && 'bg-accent/30')}>
              <span className={cn('mt-0.5 grid size-9 shrink-0 place-items-center rounded-full', meta.tone)}><meta.icon className="size-4" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium">{n.title}{!n.read && <span className="ms-2 inline-block size-2 rounded-full bg-primary align-middle" role="img" aria-label={t('notifications.unread')} />}</p>
                  <time dateTime={n.createdAt} className="shrink-0 text-xs text-muted-foreground">{f.relative(n.createdAt)}</time>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                <div className="mt-2 flex gap-2">
                  {n.href && <Button asChild variant="outline" size="xs" onClick={() => !n.read && markRead.mutate(n.id)}><Link to={n.href}>{t('notifications.view')}</Link></Button>}
                  {!n.read && <Button variant="ghost" size="xs" onClick={() => markRead.mutate(n.id)}>{t('notifications.markRead')}</Button>}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
