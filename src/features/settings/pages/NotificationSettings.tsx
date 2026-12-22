import { useTranslation } from 'react-i18next'
import { ErrorState } from '@/components/shared/ErrorState'
import { Panel } from '@/components/shared/Panel'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import type { NotificationPrefs } from '@/types/domain'
import { useNotificationPrefs, useUpdateNotificationPrefs } from '../queries'

const EVENTS: (keyof NotificationPrefs)[] = ['orderCreated', 'orderStatus', 'lowStock', 'productUpdates', 'weeklyReport']
const CHANNELS: (keyof NotificationPrefs)[] = ['channelEmail', 'channelPush']

export function NotificationSettings() {
  const { t } = useTranslation()
  const { data, error, refetch } = useNotificationPrefs()
  const update = useUpdateNotificationPrefs()

  if (error && !data) return <ErrorState error={error} onRetry={() => void refetch()} />

  const row = (key: keyof NotificationPrefs) => (
    <li key={key} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div>
        <label htmlFor={`pref-${key}`} className="text-sm font-medium">{t(`settings.notifications.${key}`)}</label>
        <p className="text-xs text-muted-foreground">{t(`settings.notifications.${key}Hint`)}</p>
      </div>
      <Switch
        id={`pref-${key}`}
        checked={data?.[key] ?? false}
        disabled={!data || update.isPending}
        onCheckedChange={(value) => data && update.mutate({ ...data, [key]: value })}
      />
    </li>
  )

  return (
    <>
      <Panel title={t('settings.notifications.eventsTitle')} description={t('settings.notifications.description')}>
        {data ? <ul className="divide-y">{EVENTS.map(row)}</ul> : <Skeleton className="h-56" />}
      </Panel>
      <Panel title={t('settings.notifications.channelsTitle')} className="mt-4">
        {data ? <ul className="divide-y">{CHANNELS.map(row)}</ul> : <Skeleton className="h-24" />}
      </Panel>
    </>
  )
}
