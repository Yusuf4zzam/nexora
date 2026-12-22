import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import i18n from '@/i18n'
import { isApiError } from './api-client'
import { getErrorMessage } from './errors'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Skip the global error toast (the caller renders its own feedback). */
      silent?: boolean
    }
  }
}

/**
 * Centralised error handling:
 *  - mutations toast their failure unless the caller opted out via `meta.silent`,
 *    or the error carries field-level details (forms render those inline)
 *  - queries only toast on *background* refetch failures; first-load failures are
 *    shown inline by <ErrorState> so the page is never blank with a stray toast.
 */
export function createQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (query.state.data === undefined) return
        if (isApiError(error) && error.status === 401) return
        toast.error(getErrorMessage(error, i18n.t.bind(i18n)))
      },
    }),
    mutationCache: new MutationCache({
      onError: (error, _vars, _ctx, mutation) => {
        if (mutation.meta?.silent) return
        if (isApiError(error) && (error.status === 401 || Object.keys(error.details).length > 0)) return
        toast.error(getErrorMessage(error, i18n.t.bind(i18n)))
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (count, error) => !(isApiError(error) && error.status >= 400 && error.status < 500) && count < 1,
      },
    },
  })
}
