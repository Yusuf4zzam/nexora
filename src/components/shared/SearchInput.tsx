import { Search, X } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { cn } from '@/lib/utils'

interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label?: string
  className?: string
}

/** Debounced search box: typing stays instant, the URL/query only updates after a pause. */
export function SearchInput({ value, onChange, placeholder, label, className }: SearchInputProps) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(value)
  const [syncedValue, setSyncedValue] = useState(value)
  const debounced = useDebouncedValue(draft, 300)

  // The value can change from outside (e.g. "clear filters"): adopt it while rendering, which React
  // handles without the extra commit an effect-driven setState would cause.
  if (value !== syncedValue) {
    setSyncedValue(value)
    setDraft(value)
  }

  // Reads the latest `value`/`onChange` without making them effect dependencies.
  const emit = useEffectEvent((next: string) => {
    if (next !== value) onChange(next)
  })
  useEffect(() => {
    emit(debounced)
  }, [debounced])

  return (
    <div className={cn('relative', className)}>
      <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="ps-9 pe-8 [&::-webkit-search-cancel-button]:hidden"
      />
      {draft && (
        <button
          type="button"
          onClick={() => { setDraft(''); onChange('') }}
          aria-label={t('common.clearSearch')}
          className="absolute end-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}
