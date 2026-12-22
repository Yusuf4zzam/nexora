import { Menu } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useStoreSettings } from '@/features/settings/queries'
import { LanguageSwitcher } from './LanguageSwitcher'
import { NotificationsMenu } from './NotificationsMenu'
import { SidebarNav } from './SidebarNav'
import { ThemeToggle } from './ThemeToggle'
import { UserMenu } from './UserMenu'

export function Topbar() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { data: settings } = useStoreSettings()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 sm:px-6">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t('nav.openMenu')}>
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="start" className="w-72 gap-0 p-0 sm:max-w-72">
          <SheetHeader className="border-b p-4">
            <SheetTitle><Logo /></SheetTitle>
            <SheetDescription className="sr-only">{t('nav.primary')}</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-3">
            <SidebarNav onNavigate={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1">
        {/* The store name is truncated inside its own (auto-direction) box, so an RTL page clips the end of a Latin name, not its start. */}
        <p className="flex min-w-0 text-sm font-medium text-muted-foreground">
          <span className="hidden shrink-0 whitespace-pre sm:inline">{t('nav.workspace')} · </span>
          <bdi className="truncate text-foreground">{settings?.storeName ?? '—'}</bdi>
        </p>
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1">
        <LanguageSwitcher />
        <ThemeToggle />
        <NotificationsMenu />
        <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
        <UserMenu />
      </div>
    </header>
  )
}
