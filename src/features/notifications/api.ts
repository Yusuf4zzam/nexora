import { api } from '@/lib/api-client'
import type { AppNotification } from '@/types/domain'

export interface NotificationsResponse {
  data: AppNotification[]
  unread: number
}

export const notificationsApi = {
  list: () => api.get<NotificationsResponse>('/api/notifications'),
  markRead: (id: string) => api.patch<{ data: AppNotification }>(`/api/notifications/${id}/read`),
  markAllRead: () => api.post<{ ok: true }>('/api/notifications/read-all'),
}
