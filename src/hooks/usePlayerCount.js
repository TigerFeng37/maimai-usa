import { useEffect, useState } from 'react'
import { getPeopleCount } from '../utils/peopleCountApi'

/** The community-reported number of people playing at an arcade, or null. */
export function usePlayerCount(storeId, enabled = true) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    setResult(null)
    if (!storeId || !enabled) return
    let cancelled = false
    getPeopleCount(storeId)
      .then((data) => {
        if (!cancelled) setResult({ count: data.count || 0, lastUpdated: data.lastUpdated || null })
      })
      .catch(() => {
        // The count is a bonus; the card works without it.
      })
    return () => {
      cancelled = true
    }
  }, [storeId, enabled])

  return result
}
