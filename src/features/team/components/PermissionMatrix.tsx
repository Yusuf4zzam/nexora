import { Check, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Panel } from '@/components/shared/Panel'
import { RoleBadge } from '@/components/shared/StatusBadges'
import { PERMISSIONS, ROLES, can, type Permission } from '@/domain/permissions'

const GROUPS: { key: string; permissions: Permission[] }[] = [
  { key: 'dashboard', permissions: PERMISSIONS.filter((p) => p.startsWith('dashboard.')) },
  { key: 'orders', permissions: PERMISSIONS.filter((p) => p.startsWith('orders.')) },
  { key: 'products', permissions: PERMISSIONS.filter((p) => p.startsWith('products.')) },
  { key: 'inventory', permissions: PERMISSIONS.filter((p) => p.startsWith('inventory.')) },
  { key: 'customers', permissions: PERMISSIONS.filter((p) => p.startsWith('customers.')) },
  { key: 'analytics', permissions: PERMISSIONS.filter((p) => p.startsWith('analytics.')) },
  { key: 'team', permissions: PERMISSIONS.filter((p) => p.startsWith('team.')) },
  { key: 'settings', permissions: PERMISSIONS.filter((p) => p.startsWith('settings.')) },
]

/** Read-only view generated from the same ROLE_PERMISSIONS the app enforces. */
export function PermissionMatrix() {
  const { t } = useTranslation()
  return (
    <Panel title={t('team.matrix.title')} description={t('team.matrix.description')} bodyClassName="px-0 pb-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
          <caption className="sr-only">{t('team.matrix.title')}</caption>
          <thead>
            <tr className="border-y bg-muted/40">
              <th scope="col" className="px-5 py-3 text-start font-medium text-muted-foreground">{t('team.matrix.permission')}</th>
              {ROLES.map((r) => <th key={r} scope="col" className="px-3 py-3 text-center"><RoleBadge role={r} /></th>)}
            </tr>
          </thead>
          {GROUPS.map((g) => (
            <tbody key={g.key} className="border-b last:border-0">
              <tr><th scope="rowgroup" colSpan={5} className="bg-muted/20 px-5 py-2 text-start text-xs font-semibold uppercase tracking-wide text-muted-foreground rtl:tracking-normal">{t(`team.matrix.groups.${g.key}`)}</th></tr>
              {g.permissions.map((p) => (
                <tr key={p} className="border-t">
                  <th scope="row" className="px-5 py-2.5 text-start font-normal">{t(`team.matrix.perms.${p}`)}</th>
                  {ROLES.map((r) => {
                    const allowed = can(r, p)
                    return (
                      <td key={r} className="px-3 py-2.5 text-center">
                        {allowed ? <Check className="mx-auto size-4 text-success" aria-label={t('team.matrix.allowed')} /> : <Minus className="mx-auto size-4 text-muted-foreground/40" aria-label={t('team.matrix.denied')} />}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </Panel>
  )
}
