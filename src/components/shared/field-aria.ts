import type { FieldError } from 'react-hook-form'

/** aria props for a control rendered inside a FormField. */
export function fieldAria(id: string, error?: FieldError, hasHint = false) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : hasHint ? `${id}-hint` : undefined,
  } as const
}
