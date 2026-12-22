import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/auth-store'
import { notificationsApi, type NotificationsResponse } from './api'

export const notificationKeys = { all: ['notifications'] as const }

export function useNotifications() {
  const authed = useAuthStore((s) => !!s.token)
  return useQuery({ queryKey: notificationKeys.all, queryFn: notificationsApi.list, enabled: authed, refetchInterval: 60_000 })
}

/** Optimistically flips the read state so the badge responds instantly. */
export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: notificationsApi.markRead,
    meta: { silent: true },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: notificationKeys.all })
      const previous = qc.getQueryData<NotificationsResponse>(notificationKeys.all)
      if (previous) {
        const target = previous.data.find((n) => n.id === id)
        qc.setQueryData<NotificationsResponse>(notificationKeys.all, {
          data: previous.data.map((n) => (n.id === id ? { ...n, read: true } : n)),
          unread: Math.max(0, previous.unread - (target && !target.read ? 1 : 0)),
        })
      }
      return { previous }
    },
    onError: (_e, _id, ctx) => ctx?.previous && qc.setQueryData(notificationKeys.all, ctx.previous),
    onSettled: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}
