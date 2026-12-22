import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types/domain'

interface AuthState {
  token: string | null
  user: User | null
  setSession: (token: string, user: User) => void
  setUser: (user: User) => void
  clear: () => void
}

/**
 * Persisted session (the "remember me" simulation). The token is validated
 * against the mock API on every app start, so a stale or revoked session is
 * dropped instead of trusted.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => set({ token, user }),
      setUser: (user) => set({ user }),
      clear: () => set({ token: null, user: null }),
    }),
    { name: 'nexora:auth', version: 1 },
  ),
)
