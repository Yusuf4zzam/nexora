import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Logo } from '@/components/shared/Logo'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useUiStore } from '@/stores/ui-store'
import { SidebarNav } from './SidebarNav'

/** Fixed desktop sidebar; collapses to an icon rail. Mobile uses a Sheet instead. */
export function Sidebar() {
  const { t } = useTranslation()
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggle = useUiStore((s) => s.toggleSidebar)

  return (
    <aside
      className={cn(
        'fixed inset-y-0 start-0 z-30 hidden flex-col border-e border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex',
        collapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <div className={cn('flex h-16 items-center border-b border-sidebar-border px-4', collapsed && 'justify-center px-0')}>
        <Logo collapsed={collapsed} />
      </div>
      <div className="scroll-thin flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav collapsed={collapsed} />
      </div>
      <div className={cn('flex items-center gap-2 border-t border-sidebar-border p-3', collapsed ? 'justify-center' : 'justify-between')}>
        {!collapsed && <p className="ps-1 text-xs text-muted-foreground">{t('nav.demoNote')}</p>}
        <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={collapsed ? t('nav.expand') : t('nav.collapse')} aria-pressed={collapsed}>
          {collapsed ? <PanelLeftOpen className="rtl:-scale-x-100" /> : <PanelLeftClose className="rtl:-scale-x-100" />}
        </Button>
      </div>
    </aside>
  )
}
