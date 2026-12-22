import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { useFormatters } from '@/hooks/use-formatters'
import type { PageMeta } from '@/types/domain'
import { cn } from '@/lib/utils'

function pageList(page: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = new Set([1, total, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - (sorted[i - 1] as number) > 1) out.push('gap')
    out.push(p)
  })
  return out
}

export function Pagination({ meta, onPageChange, className }: { meta: PageMeta | undefined; onPageChange: (page: number) => void; className?: string }) {
  const { t } = useTranslation()
  const f = useFormatters()
  if (!meta || meta.total === 0) return null
  const from = (meta.page - 1) * meta.pageSize + 1
  const to = Math.min(meta.page * meta.pageSize, meta.total)

  return (
    <nav aria-label={t('common.pagination')} className={cn('flex flex-col items-center justify-between gap-3 border-t px-4 py-3 sm:flex-row', className)}>
      <p className="text-sm text-muted-foreground tabular" aria-live="polite">
        {t('common.showing', { from: f.number(from), to: f.number(to), total: f.number(meta.total) })}
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon-sm" disabled={meta.page <= 1} onClick={() => onPageChange(meta.page - 1)} aria-label={t('common.previousPage')}>
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        {pageList(meta.page, meta.totalPages).map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-muted-foreground" aria-hidden="true">…</span>
          ) : (
            <Button
              key={p}
              variant={p === meta.page ? 'default' : 'ghost'}
              size="icon-sm"
              className="tabular"
              aria-label={t('common.goToPage', { page: f.number(p) })}
              aria-current={p === meta.page ? 'page' : undefined}
              onClick={() => onPageChange(p)}
            >
              {f.number(p)}
            </Button>
          ),
        )}
        <Button variant="outline" size="icon-sm" disabled={meta.page >= meta.totalPages} onClick={() => onPageChange(meta.page + 1)} aria-label={t('common.nextPage')}>
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </div>
    </nav>
  )
}
