import { useState } from 'react'

/**
 * A timestamp captured once when the component mounts. Reading `Date.now()` directly during render is
 * impure (two renders can disagree), and for filters it would also change the query key mid-session.
 */
export function useNow(): number {
  const [now] = useState(() => Date.now())
  return now
}
