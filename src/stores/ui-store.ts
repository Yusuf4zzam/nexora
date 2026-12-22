import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'light' | 'dark' | 'system'
export type Language = 'en' | 'ar'

interface UiState {
  theme: ThemeMode
  language: Language
  sidebarCollapsed: boolean
  setTheme: (theme: ThemeMode) => void
  setLanguage: (language: Language) => void
  toggleSidebar: () => void
}

/**
 * Global *client* UI preferences only. Anything fetched from the API lives in
 * TanStack Query; anything local to one screen lives in component state.
 * Persisted under `nexora:ui` — the inline script in index.html reads the same
 * key to avoid a theme/direction flash before React mounts.
 */
export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'system',
      language: 'en',
      sidebarCollapsed: false,
      setTheme: (theme) => set({ theme }),
      setLanguage: (language) => set({ language }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'nexora:ui', version: 1 },
  ),
)
