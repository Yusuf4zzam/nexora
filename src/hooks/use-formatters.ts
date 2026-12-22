import { useMemo } from 'react'
import { createFormatters } from '@/lib/format'
import { useUiStore } from '@/stores/ui-store'
import { useStoreCurrency } from '@/features/settings/queries'

/** Locale- and currency-aware formatters bound to the active language. */
export function useFormatters() {
  const language = useUiStore((s) => s.language)
  const currency = useStoreCurrency()
  return useMemo(() => createFormatters(language, currency), [language, currency])
}
