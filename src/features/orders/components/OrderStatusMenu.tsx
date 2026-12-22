import { ChevronDown, Loader2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button, type buttonVariants } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { nextStatuses, restocksOnTransition } from '@/domain/order-rules'
import { usePermission } from '@/hooks/use-permission'
import type { OrderStatus, OrderView } from '@/types/domain'
import type { VariantProps } from 'class-variance-authority'
import { useUpdateOrderStatus } from '../queries'

interface OrderStatusMenuProps {
  order: Pick<OrderView, 'id' | 'number' | 'status'>
  trigger?: ReactNode
  size?: VariantProps<typeof buttonVariants>['size']
  variant?: VariantProps<typeof buttonVariants>['variant']
}

const DESTRUCTIVE: OrderStatus[] = ['cancelled', 'refunded']

/** Lists only legal next states (from the shared order rules) and confirms destructive ones. */
export function OrderStatusMenu({ order, trigger, size = 'sm', variant = 'outline' }: OrderStatusMenuProps) {
  const { t } = useTranslation()
  const allowed = usePermission('orders.update')
  const update = useUpdateOrderStatus()
  const [pending, setPending] = useState<OrderStatus | null>(null)
  const options = nextStatuses(order.status)

  if (!allowed) return null

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger ?? (
            <Button variant={variant} size={size} disabled={options.length === 0 || update.isPending} aria-label={t('orders.updateStatusFor', { number: order.number })}>
              {update.isPending ? <Loader2 className="animate-spin" /> : null}
              {t('orders.updateStatus')} <ChevronDown />
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t('orders.moveTo')}</DropdownMenuLabel>
          {options.map((status) => (
            <DropdownMenuItem
              key={status}
              variant={DESTRUCTIVE.includes(status) ? 'destructive' : 'default'}
              onSelect={() => (DESTRUCTIVE.includes(status) ? setPending(status) : update.mutate({ id: order.id, status }))}
            >
              {t(`orders.status.${status}`)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => !open && setPending(null)}
        title={t('orders.confirm.title', { status: pending ? t(`orders.status.${pending}`) : '' })}
        description={t(pending && restocksOnTransition(pending) ? 'orders.confirm.cancelBody' : 'orders.confirm.refundBody', { number: order.number })}
        confirmLabel={pending ? t('orders.confirm.action', { status: t(`orders.status.${pending}`) }) : ''}
        destructive
        loading={update.isPending}
        onConfirm={() => pending && update.mutate({ id: order.id, status: pending }, { onSettled: () => setPending(null) })}
      />
    </>
  )
}
