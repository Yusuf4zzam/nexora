import type { Role } from '@/types/domain'

/**
 * Single source of truth for authorization. The UI (route guards, <Can>,
 * usePermission) and the mock API handlers both import from here, so a rule
 * can only ever be defined — and changed — in one place.
 */
export const PERMISSIONS = [
  'dashboard.view',
  'orders.view',
  'orders.update',
  'orders.export',
  'products.view',
  'products.create',
  'products.edit',
  'products.delete',
  'inventory.view',
  'inventory.adjust',
  'customers.view',
  'analytics.view',
  'analytics.export',
  'team.view',
  'team.manage',
  'settings.general',
  'settings.reset',
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const ROLES: readonly Role[] = ['owner', 'admin', 'manager', 'staff'] as const

/** Higher number = more authority. */
export const ROLE_RANK: Record<Role, number> = { owner: 4, admin: 3, manager: 2, staff: 1 }

const ALL: readonly Permission[] = PERMISSIONS

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  owner: new Set(ALL),
  admin: new Set(ALL.filter((p) => p !== 'settings.reset')),
  manager: new Set<Permission>([
    'dashboard.view',
    'orders.view',
    'orders.update',
    'orders.export',
    'products.view',
    'products.create',
    'products.edit',
    'inventory.view',
    'inventory.adjust',
    'customers.view',
    'analytics.view',
    'analytics.export',
    'team.view',
  ]),
  staff: new Set<Permission>([
    'dashboard.view',
    'orders.view',
    'orders.update',
    'products.view',
    'inventory.view',
  ]),
}

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return false
  return ROLE_PERMISSIONS[role].has(permission)
}

export function canAny(role: Role | null | undefined, permissions: readonly Permission[]): boolean {
  return permissions.some((p) => can(role, p))
}

/**
 * Role-assignment rules for team management: you need `team.manage`, and you may
 * only act on members ranked strictly below you (owners can act on admins, but
 * nobody can modify an owner except another owner).
 */
export function canManageMember(actor: Role, target: Role): boolean {
  if (!can(actor, 'team.manage')) return false
  if (target === 'owner') return actor === 'owner'
  return ROLE_RANK[actor] > ROLE_RANK[target]
}

/** Roles the actor is allowed to hand out. */
export function assignableRoles(actor: Role): Role[] {
  if (!can(actor, 'team.manage')) return []
  return ROLES.filter((r) => (r === 'owner' ? actor === 'owner' : ROLE_RANK[actor] > ROLE_RANK[r]))
}

/** Where to land a user after login / when they hit a page they cannot access. */
export function defaultLandingPath(role: Role): string {
  return can(role, 'dashboard.view') ? '/' : '/orders'
}
