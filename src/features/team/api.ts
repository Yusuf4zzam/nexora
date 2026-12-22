import { api, type DataResponse } from '@/lib/api-client'
import type { Role, User } from '@/types/domain'
import type { InviteValues } from './schemas'

export const teamApi = {
  list: () => api.get<DataResponse<User[]>>('/api/team').then((r) => r.data),
  invite: (values: InviteValues) => api.post<DataResponse<User>>('/api/team/invite', values).then((r) => r.data),
  update: ({ id, ...patch }: { id: string; role?: Role; status?: 'active' | 'suspended' }) =>
    api.patch<DataResponse<User>>(`/api/team/${id}`, patch).then((r) => r.data),
  remove: (id: string) => api.delete<void>(`/api/team/${id}`),
}
