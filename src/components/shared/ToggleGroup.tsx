import { cn } from '@/lib/utils'

interface ToggleGroupProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  label: string
  className?: string
}

/** Compact segmented control (radiogroup semantics, arrow-key friendly via native radios). */
export function ToggleGroup<T extends string>({ value, onChange, options, label, className }: ToggleGroupProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex rounded-lg bg-muted p-0.5', className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <label
            key={option.value}
            className={cn(
              'relative cursor-pointer rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              active && 'bg-card text-foreground shadow-card',
            )}
          >
            <input type="radio" name={label} value={option.value} checked={active} onChange={() => onChange(option.value)} className="sr-only" />
            {option.label}
          </label>
        )
      })}
    </div>
  )
}
