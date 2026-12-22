import type { ReactNode } from 'react'

export interface TooltipRow {
  color: string
  label: string
  value: ReactNode
  dashed?: boolean
}

/** Shared tooltip surface so every chart reads the same. */
export function ChartTooltipCard({ title, rows }: { title?: ReactNode; rows: TooltipRow[] }) {
  return (
    <div className="min-w-40 rounded-lg border bg-popover px-3 py-2.5 text-popover-foreground shadow-pop">
      {title && <p className="mb-1.5 text-xs font-medium text-muted-foreground">{title}</p>}
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-6 text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                aria-hidden="true"
                className="h-0.5 w-3 rounded-full"
                style={{ background: row.dashed ? 'transparent' : row.color, borderTop: row.dashed ? `2px dashed ${row.color}` : undefined, height: row.dashed ? 0 : undefined }}
              />
              {row.label}
            </span>
            <span className="font-semibold tabular" dir="ltr">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
