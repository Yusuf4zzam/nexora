import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { isApiError } from './api-client'

/**
 * Maps field-level API errors (`details`) onto the form. Returns true when the
 * error was fully handled inline, so the caller can skip a generic toast.
 */
export function applyServerErrors<T extends FieldValues>(err: unknown, setError: UseFormSetError<T>): boolean {
  if (!isApiError(err)) return false
  const entries = Object.entries(err.details)
  if (!entries.length) return false
  for (const [path, message] of entries) {
    setError((path === '_' ? 'root' : path) as Path<T>, { type: 'server', message })
  }
  return true
}
