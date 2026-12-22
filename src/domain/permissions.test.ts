import { describe, expect, it } from 'vitest'
import {
  PERMISSIONS,
  ROLES,
  assignableRoles,
  can,
  canAny,
  canManageMember,
  defaultLandingPath,
} from './permissions'

describe('can()', () => {
  it('denies anonymous users everything', () => {
    for (const p of PERMISSIONS) {
      expect(can(null, p)).toBe(false)
      expect(can(undefined, p)).toBe(false)
    }
  })

  it('gives owners every permission', () => {
    for (const p of PERMISSIONS) expect(can('owner', p)).toBe(true)
  })

  it('reserves settings.reset for owners', () => {
    expect(can('owner', 'settings.reset')).toBe(true)
    for (const role of ['admin', 'manager', 'staff'] as const) expect(can(role, 'settings.reset')).toBe(false)
  })

  it('lets admins do everything except reset', () => {
    for (const p of PERMISSIONS.filter((x) => x !== 'settings.reset')) expect(can('admin', p)).toBe(true)
  })

  it('stops managers from deleting products, managing the team or changing settings', () => {
    expect(can('manager', 'products.edit')).toBe(true)
    expect(can('manager', 'products.delete')).toBe(false)
    expect(can('manager', 'team.manage')).toBe(false)
    expect(can('manager', 'settings.general')).toBe(false)
    expect(can('manager', 'analytics.export')).toBe(true)
  })

  it('keeps staff to fulfilment work', () => {
    expect(can('staff', 'orders.update')).toBe(true)
    expect(can('staff', 'orders.export')).toBe(false)
    expect(can('staff', 'products.view')).toBe(true)
    expect(can('staff', 'products.create')).toBe(false)
    expect(can('staff', 'inventory.adjust')).toBe(false)
    expect(can('staff', 'customers.view')).toBe(false)
    expect(can('staff', 'analytics.view')).toBe(false)
    expect(can('staff', 'team.view')).toBe(false)
  })

  it('never lets a lower role hold something a higher role lacks', () => {
    const chain = ['staff', 'manager', 'admin', 'owner'] as const
    for (let i = 0; i < chain.length - 1; i++) {
      for (const p of PERMISSIONS) {
        if (can(chain[i], p)) expect(can(chain[i + 1], p), `${chain[i]} → ${chain[i + 1]}: ${p}`).toBe(true)
      }
    }
  })
})

describe('canAny()', () => {
  it('is true when at least one permission is granted', () => {
    expect(canAny('staff', ['team.manage', 'orders.view'])).toBe(true)
    expect(canAny('staff', ['team.manage', 'products.delete'])).toBe(false)
    expect(canAny('staff', [])).toBe(false)
  })
})

describe('team management rules', () => {
  it('only roles with team.manage can manage anyone', () => {
    expect(canManageMember('manager', 'staff')).toBe(false)
    expect(canManageMember('staff', 'staff')).toBe(false)
  })

  it('admins manage managers and staff, never peers or owners', () => {
    expect(canManageMember('admin', 'manager')).toBe(true)
    expect(canManageMember('admin', 'staff')).toBe(true)
    expect(canManageMember('admin', 'admin')).toBe(false)
    expect(canManageMember('admin', 'owner')).toBe(false)
  })

  it('owners manage everybody, including other owners', () => {
    for (const role of ROLES) expect(canManageMember('owner', role)).toBe(true)
  })

  it('assignable roles never reach the actor’s own rank unless owner', () => {
    expect(assignableRoles('owner')).toEqual(['owner', 'admin', 'manager', 'staff'])
    expect(assignableRoles('admin')).toEqual(['manager', 'staff'])
    expect(assignableRoles('manager')).toEqual([])
    expect(assignableRoles('staff')).toEqual([])
  })
})

describe('defaultLandingPath()', () => {
  it('sends roles without dashboard access to orders', () => {
    expect(defaultLandingPath('owner')).toBe('/')
    expect(defaultLandingPath('staff')).toBe('/')
  })
})
