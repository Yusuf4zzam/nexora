import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { teamApi } from './api'

export const teamKeys = { all: ['team'] as const }

export function useTeam() {
  return useQuery({ queryKey: teamKeys.all, queryFn: teamApi.list })
}

function useRefresh() {
  const qc = useQueryClient()
  return () => { for (const key of ['team', 'dashboard']) void qc.invalidateQueries({ queryKey: [key] }) }
}

export function useInviteMember() {
  const refresh = useRefresh()
  const { t } = useTranslation()
  return useMutation({ mutationFn: teamApi.invite, onSuccess: (u) => { refresh(); toast.success(t('team.invited', { name: u.name })) } })
}

export function useUpdateMember() {
  const refresh = useRefresh()
  const { t } = useTranslation()
  return useMutation({ mutationFn: teamApi.update, onSuccess: () => { refresh(); toast.success(t('team.updated')) } })
}

export function useRemoveMember() {
  const refresh = useRefresh()
  const { t } = useTranslation()
  return useMutation({ mutationFn: teamApi.remove, onSuccess: () => { refresh(); toast.success(t('team.removed')) } })
}
