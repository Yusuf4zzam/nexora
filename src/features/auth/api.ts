import { api } from '@/lib/api-client'
import type { LoginResponse } from '@/types/api'
import type { User } from '@/types/domain'
import type { ChangePasswordValues, ForgotPasswordValues, LoginValues, ProfileValues } from './schemas'

export const authApi = {
  login: (values: LoginValues) => api.post<LoginResponse>('/api/auth/login', values),
  logout: () => api.post<{ ok: true }>('/api/auth/logout'),
  me: () => api.get<{ user: User }>('/api/auth/me'),
  forgotPassword: (values: ForgotPasswordValues) => api.post<{ ok: true }>('/api/auth/forgot-password', values),
  updateProfile: (values: ProfileValues) => api.patch<{ user: User }>('/api/me', values),
  changePassword: (values: ChangePasswordValues) => api.post<{ ok: true }>('/api/me/password', values),
}
