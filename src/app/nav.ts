import {
  BarChart3, Bell, LayoutDashboard, Package, Settings, ShoppingCart, Users, UsersRound, Warehouse, type LucideIcon,
} from 'lucide-react'
import type { Permission } from '@/domain/permissions'

export interface NavItem {
  key: string
  to: string
  icon: LucideIcon
  permission: Permission | null
  end?: boolean
}

export interface NavGroup {
  key: string
  items: NavItem[]
}

/** Labels live in i18n under `nav.<key>`; visibility mirrors the route guards. */
export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'overview',
    items: [{ key: 'dashboard', to: '/', icon: LayoutDashboard, permission: 'dashboard.view', end: true }],
  },
  {
    key: 'commerce',
    items: [
      { key: 'orders', to: '/orders', icon: ShoppingCart, permission: 'orders.view' },
      { key: 'products', to: '/products', icon: Package, permission: 'products.view' },
      { key: 'inventory', to: '/inventory', icon: Warehouse, permission: 'inventory.view' },
      { key: 'customers', to: '/customers', icon: Users, permission: 'customers.view' },
    ],
  },
  {
    key: 'insights',
    items: [{ key: 'analytics', to: '/analytics', icon: BarChart3, permission: 'analytics.view' }],
  },
  {
    key: 'workspace',
    items: [
      { key: 'team', to: '/team', icon: UsersRound, permission: 'team.view' },
      { key: 'notifications', to: '/notifications', icon: Bell, permission: null },
      { key: 'settings', to: '/settings', icon: Settings, permission: null },
    ],
  },
]
