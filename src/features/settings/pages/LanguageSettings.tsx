import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Panel } from '@/components/shared/Panel'
import { useFormatters } from '@/hooks/use-formatters'
import { useNow } from '@/hooks/use-now'
import { cn } from '@/lib/utils'
import { useUiStore, type Language } from '@/stores/ui-store'

const LANGUAGES: { value: Language; name: string; native: string }[] = [
  { value: 'en', name: 'English', native: 'English' },
  { value: 'ar', name: 'Arabic', native: 'العربية' },
]

export function LanguageSettings() {
  const { t } = useTranslation()
  const f = useFormatters()
  const now = useNow()
  const language = useUiStore((s) => s.language)
  const setLanguage = useUiStore((s) => s.setLanguage)

  return (
    <Panel title={t('settings.language.title')} description={t('settings.language.description')}>
      <div role="radiogroup" aria-label={t('settings.language.title')} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {LANGUAGES.map(({ value, name, native }) => {
          const active = language === value
          return (
            <label key={value} lang={value} dir={value === 'ar' ? 'rtl' : 'ltr'} className={cn('flex cursor-pointer items-center justify-between rounded-xl border-2 p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring', active ? 'border-primary bg-accent/40' : 'border-border hover:border-primary/40')}>
              <input type="radio" name="language" value={value} checked={active} onChange={() => setLanguage(value)} className="sr-only" />
              <span>
                <span className="block text-base font-semibold">{native}</span>
                <span className="block text-sm text-muted-foreground" lang="en" dir="ltr">{name}</span>
              </span>
              {active && <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3.5" /></span>}
            </label>
          )
        })}
      </div>
      <div className="mt-6 rounded-xl border bg-muted/40 p-4 text-sm">
        <p className="font-medium">{t('settings.language.preview')}</p>
        <dl className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div><dt className="text-xs text-muted-foreground">{t('settings.language.date')}</dt><dd className="font-medium">{f.date(now)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('settings.language.currency')}</dt><dd className="font-medium">{f.currency(12840.5)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('settings.language.number')}</dt><dd className="font-medium">{f.number(1234567)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">{t('settings.language.direction')}</dt><dd className="font-medium">{t(language === 'ar' ? 'settings.language.rtl' : 'settings.language.ltr')}</dd></div>
        </dl>
      </div>
    </Panel>
  )
}
