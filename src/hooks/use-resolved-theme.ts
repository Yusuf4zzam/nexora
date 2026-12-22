import { useSyncExternalStore } from 'react'
import { useUiStore } from '@/stores/ui-store'

const query = '(prefers-color-scheme: dark)'

function subscribe(cb: () => void) {
  const mql = window.matchMedia(query)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}

/** Resolves 'system' to the concrete light/dark value currently in effect. */
export function useResolvedTheme(): 'light' | 'dark' {
  const theme = useUiStore((s) => s.theme)
  const systemDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
  if (theme === 'system') return systemDark ? 'dark' : 'light'
  return theme
}
