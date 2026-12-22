import { MoreHorizontal, ShieldCheck, Trash2, UserCheck, UserX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable, type Column } from '@/components/shared/DataTable'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageHeader } from '@/components/shared/PageHeader'
import { MemberStatusBadge, RoleBadge } from '@/components/shared/StatusBadges'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { assignableRoles, can, canManageMember } from '@/domain/permissions'
import { useFormatters } from '@/hooks/use-formatters'
import { useAuthStore } from '@/stores/auth-store'
import type { User } from '@/types/domain'
import { InviteDialog } from '../components/InviteDialog'
import { PermissionMatrix } from '../components/PermissionMatrix'
import { useRemoveMember, useTeam, useUpdateMember } from '../queries'
import { UsersRound } from 'lucide-react'

export function TeamPage() {
  const { t } = useTranslation()
  const f = useFormatters()
  const me = useAuthStore((s) => s.user)
  const { data, isLoading, error, refetch } = useTeam()
  const update = useUpdateMember()
  const remove = useRemoveMember()
  const [toRemove, setToRemove] = useState<User | null>(null)
  // Hooks must run unconditionally; RequireAuth guarantees a user, but fall back to the least-privileged role.
  const meId = me?.id
  const actorRole = me?.role ?? 'staff'
  const canManage = can(actorRole, 'team.manage')

  const columns = useMemo<Column<User>[]>(() => [
    {
      id: 'member', header: t('team.columns.member'),
      cell: (u) => (
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar name={u.name} hue={u.avatarHue} className="size-9" />
          <div className="min-w-0">
            <p className="truncate font-medium">{u.name}{u.id === meId && <span className="ms-2 text-xs font-normal text-muted-foreground">({t('team.you')})</span>}</p>
            <p className="max-w-56 truncate text-xs text-muted-foreground" dir="ltr">{u.email}</p>
          </div>
        </div>
      ),
    },
    { id: 'role', header: t('team.columns.role'), cell: (u) => <RoleBadge role={u.role} /> },
    { id: 'status', header: t('common.status'), hideBelow: 'sm', cell: (u) => <MemberStatusBadge status={u.status} /> },
    { id: 'title', header: t('team.columns.title'), hideBelow: 'lg', cell: (u) => <span className="text-muted-foreground">{u.title || '—'}</span> },
    { id: 'active', header: t('team.columns.lastActive'), hideBelow: 'md', cell: (u) => <span className="text-muted-foreground">{f.relative(u.lastActiveAt)}</span> },
    {
      id: 'actions', header: <span className="sr-only">{t('common.actions')}</span>, align: 'end',
      cell: (u) => {
        if (!canManage || u.id === meId || !canManageMember(actorRole, u.role)) return null
        const roles = assignableRoles(actorRole).filter((r) => r !== u.role)
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={t('team.rowActions', { name: u.name })}><MoreHorizontal /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">{t('team.changeRole')}</DropdownMenuLabel>
              {roles.map((r) => <DropdownMenuItem key={r} onSelect={() => update.mutate({ id: u.id, role: r })}><ShieldCheck /> {t(`team.roles.${r}`)}</DropdownMenuItem>)}
              <DropdownMenuSeparator />
              {u.status === 'suspended'
                ? <DropdownMenuItem onSelect={() => update.mutate({ id: u.id, status: 'active' })}><UserCheck /> {t('team.reactivate')}</DropdownMenuItem>
                : <DropdownMenuItem onSelect={() => update.mutate({ id: u.id, status: 'suspended' })}><UserX /> {t('team.suspend')}</DropdownMenuItem>}
              <DropdownMenuItem variant="destructive" onSelect={() => setToRemove(u)}><Trash2 /> {t('team.remove')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ], [t, f, meId, actorRole, canManage, update])

  if (!me) return null

  return (
    <>
      <PageHeader title={t('team.title')} description={t('team.description')} actions={canManage && <InviteDialog actorRole={actorRole} />} />
      <Tabs defaultValue="members">
        <TabsList className="mb-3">
          <TabsTrigger value="members">{t('team.tabs.members')}</TabsTrigger>
          <TabsTrigger value="roles">{t('team.tabs.roles')}</TabsTrigger>
        </TabsList>
        <TabsContent value="members">
          <div className="surface overflow-hidden">
            <DataTable
              caption={t('team.title')} columns={columns} rows={data} rowKey={(u) => u.id}
              isLoading={isLoading} error={error} onRetry={() => void refetch()} skeletonRows={5}
              empty={<EmptyState icon={UsersRound} title={t('team.empty')} />}
            />
          </div>
          {!canManage && <p className="mt-3 text-sm text-muted-foreground">{t('team.readOnly')}</p>}
        </TabsContent>
        <TabsContent value="roles"><PermissionMatrix /></TabsContent>
      </Tabs>

      <ConfirmDialog
        open={toRemove !== null}
        onOpenChange={(o) => !o && setToRemove(null)}
        title={t('team.removeConfirm.title', { name: toRemove?.name ?? '' })}
        description={t('team.removeConfirm.body')}
        confirmLabel={t('team.removeConfirm.action')}
        destructive
        loading={remove.isPending}
        onConfirm={() => toRemove && remove.mutate(toRemove.id, { onSettled: () => setToRemove(null) })}
      />
    </>
  )
}
