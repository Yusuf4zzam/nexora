import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Panel } from '@/components/shared/Panel'
import { cn } from '@/lib/utils'
import { useUiStore, type ThemeMode } from '@/stores/ui-store'

const THEMES: { value: ThemeMode; icon: LucideIcon; preview: string }[] = [
  { value: 'light', icon: Sun, preview: 'bg-[oklch(0.982_0.003_250)] text-[oklch(0.2_0.02_260)]' },
  { value: 'dark', icon: Moon, preview: 'bg-[oklch(0.155_0.012_255)] text-[oklch(0.95_0.005_250)]' },
  { value: 'system', icon: Monitor, preview: 'bg-gradient-to-r from-[oklch(0.982_0.003_250)] from-50% to-[oklch(0.155_0.012_255)] to-50% text-[oklch(0.5_0.02_255)]' },
]

export function AppearanceSettings() {
  const { t } = useTranslation()
  const theme = useUiStore((s) => s.theme)
  const setTheme = useUiStore((s) => s.setTheme)
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUiStore((s) => s.toggleSidebar)

  return (
    <Panel title={t('settings.appearance.title')} description={t('settings.appearance.description')}>
      <fieldset>
        <legend className="mb-3 text-sm font-medium">{t('settings.appearance.theme')}</legend>
        <div role="radiogroup" aria-label={t('settings.appearance.theme')} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {THEMES.map(({ value, icon: Icon, preview }) => {
            const active = theme === value
            return (
              <label key={value} className={cn('cursor-pointer overflow-hidden rounded-xl border-2 bg-card transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring', active ? 'border-primary' : 'border-border hover:border-primary/40')}>
                <input type="radio" name="theme" value={value} checked={active} onChange={() => setTheme(value)} className="sr-only" />
                <span className={cn('grid h-20 place-items-center', preview)}><Icon className="size-6" aria-hidden="true" /></span>
                <span className="flex items-center justify-between px-3 py-2.5 text-sm font-medium">
                  {t(`settings.appearance.${value}`)}
                  {active && <span className="size-2 rounded-full bg-primary" aria-hidden="true" />}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="mt-6 flex items-center justify-between gap-4 border-t pt-5">
        <div>
          <p className="text-sm font-medium">{t('settings.appearance.compactSidebar')}</p>
          <p className="text-xs text-muted-foreground">{t('settings.appearance.compactSidebarHint')}</p>
        </div>
        <button
          type="button" role="switch" aria-checked={collapsed} aria-label={t('settings.appearance.compactSidebar')} onClick={toggleSidebar}
          className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring', collapsed ? 'bg-primary' : 'bg-input')}
        >
          <span aria-hidden="true" className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', collapsed ? 'start-[1.375rem]' : 'start-0.5')} />
        </button>
      </div>
    </Panel>
  )
}
