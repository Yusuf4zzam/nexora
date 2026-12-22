import type { LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface StatTileProps {
  label: string
  value: string | undefined
  icon: LucideIcon
  tone?: 'default' | 'warning' | 'danger' | 'success'
  hint?: string
  onClick?: () => void
  pressed?: boolean
}

const TONES = {
  default: 'bg-accent text-accent-foreground',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-destructive',
  success: 'bg-success-soft text-success',
}

export function StatTile({ label, value, icon: Icon, tone = 'default', hint, onClick, pressed }: StatTileProps) {
  const body = (
    <>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', TONES[tone])}><Icon className="size-5" aria-hidden="true" /></span>
      <span className="min-w-0 text-start">
        <span className="block text-sm text-muted-foreground">{label}</span>
        {value === undefined ? <Skeleton className="mt-1 h-7 w-20" /> : <span className="block text-2xl font-semibold leading-tight tracking-tight tabular">{value}</span>}
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </>
  )
  const base = 'surface flex items-center gap-4 p-4'
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={pressed} className={cn(base, 'w-full outline-none transition-all hover:border-primary/40 hover:shadow-pop focus-visible:ring-2 focus-visible:ring-ring', pressed && 'border-primary/60 ring-1 ring-primary/30')}>{body}</button>
  ) : (
    <div className={base}>{body}</div>
  )
}
