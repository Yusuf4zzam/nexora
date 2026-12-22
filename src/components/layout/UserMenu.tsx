import { LogOut, Settings, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { RoleBadge } from '@/components/shared/StatusBadges'
import { UserAvatar } from '@/components/shared/UserAvatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useLogout } from '@/features/auth/hooks'
import { useAuthStore } from '@/stores/auth-store'

export function UserMenu() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const logout = useLogout()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-2 rounded-full p-0.5 outline-none ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t('nav.accountMenu')}
      >
        <UserAvatar name={user.name} hue={user.avatarHue} className="size-9" decorative />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex flex-col gap-1.5 py-2.5 font-normal">
          <span className="text-sm font-semibold">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground" dir="ltr">{user.email}</span>
          <span><RoleBadge role={user.role} /></span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings/profile"><UserRound /> {t('nav.profile')}</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings"><Settings /> {t('nav.settings')}</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => logout.mutate(undefined, { onSettled: () => { void navigate('/login', { replace: true }) } })}
        >
          <LogOut className="rtl:-scale-x-100" /> {t('auth.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
