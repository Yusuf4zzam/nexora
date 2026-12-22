import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { ErrorState } from './ErrorState'

export interface SortState {
  key: string
  dir: 'asc' | 'desc'
}

export interface Column<T> {
  id: string
  header: ReactNode
  cell: (row: T) => ReactNode
  /** When set the column header becomes a sort button using this server-side key. */
  sortKey?: string
  align?: 'start' | 'end'
  className?: string
  /** Hide the column below this breakpoint to keep small screens readable. */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl'
}

const HIDE: Record<NonNullable<Column<unknown>['hideBelow']>, string> = {
  sm: 'hidden sm:table-cell',
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
}

interface DataTableProps<T> {
  caption: string
  columns: Column<T>[]
  rows: T[] | undefined
  rowKey: (row: T) => string
  isLoading?: boolean
  isFetching?: boolean
  error?: unknown
  onRetry?: () => void
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  onRowClick?: (row: T) => void
  empty: ReactNode
  skeletonRows?: number
  className?: string
}

/** Clicks that start on (or inside) one of these keep their own behaviour instead of opening the row. */
const INTERACTIVE = 'a,button,input,select,textarea,label,summary,[role="button"],[role="menuitem"],[role="checkbox"],[role="switch"]'

/**
 * Row activation is a pointer convenience only: every clickable row also exposes a real link in its first
 * cell, so keyboard and screen-reader users never depend on the row handler.
 * React events bubble through portals (menus, dialogs rendered from a cell), so anything outside the row's
 * own DOM subtree is ignored as well.
 */
function rowActivation<T>(row: T, onRowClick: (row: T) => void) {
  return (event: MouseEvent<HTMLTableRowElement>) => {
    const target = event.target as Element
    if (!event.currentTarget.contains(target) || target.closest(INTERACTIVE)) return
    onRowClick(row)
  }
}

export function DataTable<T>({
  caption, columns, rows, rowKey, isLoading, isFetching, error, onRetry, sort, onSortChange, onRowClick, empty, skeletonRows = 8, className,
}: DataTableProps<T>) {
  const { t } = useTranslation()

  const toggleSort = (key: string) => {
    if (!onSortChange) return
    if (sort?.key === key) onSortChange({ key, dir: sort.dir === 'asc' ? 'desc' : 'asc' })
    else onSortChange({ key, dir: 'asc' })
  }

  if (error && !rows) return <ErrorState error={error} onRetry={onRetry} />

  const showEmpty = !isLoading && rows && rows.length === 0

  return (
    <div className={cn('relative', className)}>
      <Table aria-busy={isLoading || isFetching}>
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {columns.map((col) => {
              const active = sort?.key === col.sortKey
              const ariaSort = col.sortKey ? (active ? (sort?.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined
              return (
                <TableHead
                  key={col.id}
                  aria-sort={ariaSort}
                  className={cn('h-11 text-xs font-medium uppercase tracking-wide text-muted-foreground rtl:tracking-normal', col.align === 'end' ? 'text-end' : 'text-start', col.hideBelow && HIDE[col.hideBelow])}
                >
                  {col.sortKey ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.sortKey as string)}
                      className={cn('-mx-2 inline-flex items-center gap-1 rounded-md px-2 py-1 uppercase outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring rtl:tracking-normal', active && 'text-foreground', col.align === 'end' && 'flex-row-reverse')}
                      aria-label={t('common.sortBy', { column: typeof col.header === 'string' ? col.header : col.id })}
                    >
                      {col.header}
                      {active ? (sort?.dir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />) : <ChevronsUpDown className="size-3 opacity-50" />}
                    </button>
                  ) : (
                    col.header
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody className={cn('transition-opacity', isFetching && !isLoading && 'opacity-60')}>
          {isLoading &&
            Array.from({ length: skeletonRows }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                {columns.map((col) => (
                  <TableCell key={col.id} className={cn('py-3.5', col.hideBelow && HIDE[col.hideBelow])}>
                    <Skeleton className={cn('h-4', col.align === 'end' ? 'ms-auto w-14' : 'w-24')} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          {!isLoading &&
            rows?.map((row) => (
              <TableRow
                key={rowKey(row)}
                onClick={onRowClick ? rowActivation(row, onRowClick) : undefined}
                // focus-within mirrors the hover highlight so keyboard users can see which row holds focus.
                className={cn('focus-within:bg-muted/50', onRowClick && 'cursor-pointer')}
              >
                {columns.map((col) => (
                  <TableCell key={col.id} className={cn('py-3', col.align === 'end' ? 'text-end' : 'text-start', col.hideBelow && HIDE[col.hideBelow], col.className)}>
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {showEmpty && empty}
    </div>
  )
}
