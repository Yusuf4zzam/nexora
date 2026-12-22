import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PanelProps {
  title?: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  id?: string
}

/** Standard surface with an optional header row. */
export function Panel({ title, description, action, children, className, bodyClassName, id }: PanelProps) {
  const headingId = id ? `${id}-title` : undefined
  return (
    <section aria-labelledby={title ? headingId : undefined} className={cn('surface flex flex-col', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            {title && <h2 id={headingId} className="text-[15px] font-semibold leading-tight">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      <div className={cn('flex-1 p-5', title && 'pt-4', bodyClassName)}>{children}</div>
    </section>
  )
}
