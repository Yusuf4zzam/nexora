import type { TFunction } from 'i18next'
import { isApiError } from './api-client'

/**
 * Single place that turns any thrown value into a user-facing, translated
 * sentence. API error codes map to `errors.<code>`; the server message is the
 * fallback so an unknown code is still readable.
 */
export function getErrorMessage(err: unknown, t: TFunction): string {
  if (isApiError(err)) {
    return t(`errors.${err.code}`, { defaultValue: err.message })
  }
  if (err instanceof Error && err.name !== 'AbortError') return t('errors.unknown_error')
  return t('errors.unknown_error')
}
