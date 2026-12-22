import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Filter/sort/page state kept in the URL, so list views are shareable,
 * survive refresh and work with the back button. Values equal to their
 * default are omitted to keep URLs clean. Changing any filter resets `page`.
 */
export function useUrlState<D extends { [K in keyof D]: string }>(defaults: D) {
  const [params, setParams] = useSearchParams()

  const state = useMemo(() => {
    const result: Record<string, string> = { ...defaults }
    for (const key of Object.keys(defaults)) {
      const value = params.get(key)
      if (value !== null) result[key] = value
    }
    return result as D
  }, [params, defaults])

  const update = useCallback(
    (patch: Partial<D>, { keepPage = false }: { keepPage?: boolean } = {}) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [key, value] of Object.entries<string | undefined>(patch)) {
            if (value === undefined || value === (defaults as Record<string, string>)[key] || value === '') next.delete(key)
            else next.set(key, value)
          }
          if (!keepPage && !('page' in patch)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    [setParams, defaults],
  )

  const reset = useCallback(() => setParams({}, { replace: true }), [setParams])
  return { state, update, reset }
}
