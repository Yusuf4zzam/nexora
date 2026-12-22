import { useUiStore } from '@/stores/ui-store'

/** Layout direction derived from the active language. */
export function useDirection() {
  const language = useUiStore((s) => s.language)
  const isRtl = language === 'ar'
  return { dir: isRtl ? ('rtl' as const) : ('ltr' as const), isRtl, language }
}
