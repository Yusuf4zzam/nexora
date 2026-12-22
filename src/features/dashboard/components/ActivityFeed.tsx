import { Activity } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/shared/EmptyState'
import { Panel } from '@/components/shared/Panel'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useFormatters } from '@/hooks/use-formatters'
import type { ActivityView } from '@/types/api'

export function ActivityFeed({ items }: { items: ActivityView[] | undefined }) {
  const { t } = useTranslation()
  const f = useFormatters()

  const describe = (a: ActivityView) =>
    t(`dashboard.activity.${a.type}`, {
      actor: a.actor?.name ?? t('common.system'),
      subject: a.subject,
      detail: a.type === 'order_status' ? t(`orders.status.${a.detail}`, { defaultValue: a.detail }) : a.type === 'team_invited' || a.type === 'team_role_changed' ? t(`team.roles.${a.detail}`, { defaultValue: a.detail }) : a.detail,
    })

  return (
    <Panel id="activity" title={t('dashboard.activity.title')} description={t('dashboard.activity.description')} className="h-full">
      {!items ? (
        <div className="space-y-4">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
      ) : items.length === 0 ? (
        <EmptyState icon={Activity} title={t('dashboard.activity.empty')} />
      ) : (
        <ol className="relative space-y-5">
          <span aria-hidden="true" className="absolute inset-y-2 start-4 w-px bg-border" />
          {items.map((a) => (
            <li key={a.id} className="relative flex gap-3">
              <UserAvatar name={a.actor?.name ?? 'Nexora'} hue={a.actor?.avatarHue ?? 200} className="z-10 size-8 ring-4 ring-card" />
              <div className="min-w-0 pt-0.5">
                <p className="text-sm leading-snug">{describe(a)}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{f.relative(a.createdAt)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  )
}
