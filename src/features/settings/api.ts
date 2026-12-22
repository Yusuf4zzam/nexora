import { api, type DataResponse } from '@/lib/api-client'
import type { NotificationPrefs, StoreSettings } from '@/types/domain'
import type { DemoFlagsDto } from './types'
import type { GeneralSettingsValues } from './schemas'

export const settingsApi = {
  get: () => api.get<DataResponse<StoreSettings>>('/api/settings').then((r) => r.data),
  update: (values: GeneralSettingsValues) => api.put<DataResponse<StoreSettings>>('/api/settings', values).then((r) => r.data),
  getPrefs: () => api.get<DataResponse<NotificationPrefs>>('/api/notification-prefs').then((r) => r.data),
  updatePrefs: (values: NotificationPrefs) => api.put<DataResponse<NotificationPrefs>>('/api/notification-prefs', values).then((r) => r.data),
  getFlags: () => api.get<DataResponse<DemoFlagsDto>>('/api/demo/flags').then((r) => r.data),
  updateFlags: (values: DemoFlagsDto) => api.put<DataResponse<DemoFlagsDto>>('/api/demo/flags', values).then((r) => r.data),
  resetDemo: () => api.post<{ ok: true }>('/api/demo/reset'),
}
