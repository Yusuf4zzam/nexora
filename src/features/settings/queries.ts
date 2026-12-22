import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { settingsApi } from './api'

export const settingsKeys = {
  general: ['settings'] as const,
  prefs: ['notification-prefs'] as const,
  flags: ['demo-flags'] as const,
}

export function useStoreSettings() {
  const authed = useAuthStore((s) => !!s.token)
  return useQuery({ queryKey: settingsKeys.general, queryFn: settingsApi.get, enabled: authed, staleTime: 5 * 60_000 })
}

/** Store currency, defaulting to USD until settings have loaded. */
export function useStoreCurrency(): string {
  return useStoreSettings().data?.currency ?? 'USD'
}

export function useUpdateSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: settingsApi.update,
    onSuccess: (data) => qc.setQueryData(settingsKeys.general, data),
  })
}

export function useNotificationPrefs() {
  return useQuery({ queryKey: settingsKeys.prefs, queryFn: settingsApi.getPrefs })
}

export function useUpdateNotificationPrefs() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: settingsApi.updatePrefs,
    onSuccess: (data) => qc.setQueryData(settingsKeys.prefs, data),
  })
}

export function useDemoFlags() {
  return useQuery({ queryKey: settingsKeys.flags, queryFn: settingsApi.getFlags })
}

export function useUpdateDemoFlags() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: settingsApi.updateFlags,
    onSuccess: (data) => qc.setQueryData(settingsKeys.flags, data),
  })
}

export function useResetDemo() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: settingsApi.resetDemo,
    onSuccess: () => qc.invalidateQueries(),
  })
}
