import type { ReactNode } from 'react'
import type { FieldError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FormFieldProps {
  id: string
  label: string
  error?: FieldError
  hint?: string
  required?: boolean
  className?: string
  children: ReactNode
}

/** Label + control + translated error, wired for assistive tech via ids. */
export function FormField({ id, label, error, hint, required, className, children }: FormFieldProps) {
  const { t } = useTranslation()
  return (
    <div className={cn('grid gap-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true" className="text-destructive"> *</span>}
      </Label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error?.message && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {t(error.message, { defaultValue: error.message })}
        </p>
      )}
    </div>
  )
}
