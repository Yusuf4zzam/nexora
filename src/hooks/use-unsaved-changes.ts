import { useCallback, useEffect, useRef } from 'react'
import { useBlocker, type Blocker } from 'react-router-dom'

interface UnsavedChangesGuard {
  /** Pass to <UnsavedChangesDialog />. */
  blocker: Blocker
  /**
   * Runs `action` (typically a save that ends in a redirect) with the guard switched off, so a successful
   * save is never mistaken for abandoning the form. The guard comes back on if `action` throws.
   */
  saveAndLeave: <T>(action: () => Promise<T>) => Promise<T>
}

/**
 * Protects a form with unsaved edits: in-app navigation is held until the user confirms, and a reload or
 * tab close triggers the browser's native "leave site?" prompt.
 */
export function useUnsavedChanges(dirty: boolean): UnsavedChangesGuard {
  const bypass = useRef(false)

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && !bypass.current && currentLocation.pathname !== nextLocation.pathname,
  )

  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!bypass.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const saveAndLeave = useCallback(async <T,>(action: () => Promise<T>) => {
    bypass.current = true
    try {
      return await action()
    } catch (error) {
      bypass.current = false
      throw error
    }
  }, [])

  return { blocker, saveAndLeave }
}
