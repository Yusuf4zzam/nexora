import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { authApi } from './api'

export const authKeys = { me: ['auth', 'me'] as const }

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: authApi.login,
    meta: { silent: true }, // the login form renders its own inline error
    onSuccess: ({ token, user }) => {
      qc.clear()
      setSession(token, user)
    },
  })
}

export function useLogout() {
  const clear = useAuthStore((s) => s.clear)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: authApi.logout,
    meta: { silent: true },
    onSettled: () => {
      clear()
      qc.clear()
    },
  })
}

/** Re-validates the persisted session with the API once per page load. */
export function useSessionCheck() {
  const token = useAuthStore((s) => s.token)
  const setUser = useAuthStore((s) => s.setUser)
  const query = useQuery({
    queryKey: authKeys.me,
    queryFn: authApi.me,
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  })
  useEffect(() => {
    if (query.data) setUser(query.data.user)
  }, [query.data, setUser])
  return query
}

export function useForgotPassword() {
  return useMutation({ mutationFn: authApi.forgotPassword, meta: { silent: true } })
}

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: ({ user }) => setUser(user),
  })
}

export function useChangePassword() {
  return useMutation({ mutationFn: authApi.changePassword })
}
