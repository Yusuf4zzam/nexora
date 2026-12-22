import { Bell, CheckCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useFormatters } from '@/hooks/use-formatters'
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/features/notifications/queries'
import { NOTIFICATION_ICONS } from './notification-icons'
import { cn } from '@/lib/utils'
import { useState } from 'react'

export function NotificationsMenu() {
  const { t } = useTranslation()
  const f = useFormatters()
  const [open, setOpen] = useState(false)
  const { data } = useNotifications()
  const markRead = useMarkNotificationRead()
  const markAll = useMarkAllNotificationsRead()
  const unread = data?.unread ?? 0

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={t('notifications.openLabel', { n: f.number(unread) })}>
          <Bell />
          {unread > 0 && (
            <span aria-hidden="true" className="absolute end-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-4 text-white">
              {unread > 9 ? '9+' : f.number(unread)}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[22rem] max-w-[calc(100vw-1.5rem)] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-sm font-semibold">{t('notifications.title')}</h2>
          <Button variant="ghost" size="xs" disabled={unread === 0 || markAll.isPending} onClick={() => markAll.mutate()}>
            <CheckCheck /> {t('notifications.markAllRead')}
          </Button>
        </div>
        <ul className="scroll-thin max-h-[22rem] divide-y overflow-y-auto">
          {data?.data.slice(0, 6).map((n) => {
            const meta = NOTIFICATION_ICONS[n.kind]
            return (
              <li key={n.id}>
                <Link
                  to={n.href ?? '/notifications'}
                  onClick={() => { if (!n.read) markRead.mutate(n.id); setOpen(false) }}
                  className={cn('flex gap-3 px-4 py-3 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60', !n.read && 'bg-accent/40')}
                >
                  <span className={cn('mt-0.5 grid size-8 shrink-0 place-items-center rounded-full', meta.tone)}>
                    <meta.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium leading-snug">{n.title}</span>
                      {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" role="img" aria-label={t('notifications.unread')} />}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">{n.body}</span>
                    <span className="mt-1 block text-[11px] text-muted-foreground">{f.relative(n.createdAt)}</span>
                  </span>
                </Link>
              </li>
            )
          })}
          {data && data.data.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted-foreground">{t('notifications.empty')}</li>}
        </ul>
        <div className="border-t p-2">
          <Button asChild variant="ghost" size="sm" className="w-full" onClick={() => setOpen(false)}>
            <Link to="/notifications">{t('notifications.viewAll')}</Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
