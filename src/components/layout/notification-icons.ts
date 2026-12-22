import { AlertTriangle, PackageX, ShoppingBag, Sparkles, UserPlus, type LucideIcon } from 'lucide-react'
import type { NotificationKind } from '@/types/domain'

export const NOTIFICATION_ICONS: Record<NotificationKind, { icon: LucideIcon; tone: string }> = {
  low_stock: { icon: AlertTriangle, tone: 'bg-warning-soft text-warning' },
  out_of_stock: { icon: PackageX, tone: 'bg-danger-soft text-destructive' },
  order: { icon: ShoppingBag, tone: 'bg-info-soft text-info' },
  team: { icon: UserPlus, tone: 'bg-accent text-accent-foreground' },
  system: { icon: Sparkles, tone: 'bg-muted text-muted-foreground' },
}
