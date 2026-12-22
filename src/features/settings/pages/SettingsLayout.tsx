import { Bell, Globe, Palette, Store, UserRound, type LucideIcon } from 'lucide-react'
import { Outlet, NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/shared/PageHeader'
import { can, type Permission } from '@/domain/permissions'
import { useRole } from '@/hooks/use-permission'
import { cn } from '@/lib/utils'

const SECTIONS: { key: string; to: string; icon: LucideIcon; permission: Permission | null }[] = [
  { key: 'general', to: '/settings/general', icon: Store, permission: 'settings.general' },
  { key: 'profile', to: '/settings/profile', icon: UserRound, permission: null },
  { key: 'appearance', to: '/settings/appearance', icon: Palette, permission: null },
  { key: 'language', to: '/settings/language', icon: Globe, permission: null },
  { key: 'notifications', to: '/settings/notifications', icon: Bell, permission: null },
]

export function SettingsLayout() {
  const { t } = useTranslation()
  const role = useRole()
  const sections = SECTIONS.filter((s) => s.permission === null || can(role, s.permission))

  return (
    <>
      <PageHeader title={t('settings.title')} description={t('settings.description')} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[14rem_1fr]">
        <nav aria-label={t('settings.title')} className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
          {sections.map((s) => (
            <NavLink
              key={s.key} to={s.to}
              className={({ isActive }) => cn('flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring', isActive && 'bg-accent text-accent-foreground hover:bg-accent')}
            >
              <s.icon className="size-4" aria-hidden="true" /> {t(`settings.sections.${s.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0 max-w-3xl"><Outlet /></div>
      </div>
    </>
  )
}
