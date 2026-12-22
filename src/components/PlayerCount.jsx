import { useEffect, useRef, useState } from 'react'
import { Add, Subtract } from '@carbon/icons-react'
import { getPeopleCount, updatePeopleCount } from '../utils/peopleCountApi'
import { loginWithDiscord } from '../utils/authApi'
import { useSession } from '../lib/session'

const POLL_INTERVAL = 5000

function formatUpdated(timestamp) {
  if (!timestamp) return null
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return null

  const now = new Date()
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const days = Math.round((startOfDay(now) - startOfDay(date)) / 86400000)
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  if (days === 0) return `today at ${time}`
  if (days === 1) return `yesterday at ${time}`
  return `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at ${time}`
}

/**
 * How many people are playing right now, reported by players at the arcade.
 * Anyone can read it; signed-in players can change it with the stepper.
 */
function PlayerCount({ storeId }) {
  const { user } = useSession()
  const [count, setCount] = useState(0)
  const [draft, setDraft] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [updatedBy, setUpdatedBy] = useState(null)

  // Mirrors of state for the polling loop, which must not restart on every change.
  const latest = useRef({ count, draft, saving, lastUpdated })
  useEffect(() => {
    latest.current = { count, draft, saving, lastUpdated }
  }, [count, draft, saving, lastUpdated])

  useEffect(() => {
    let cancelled = false

    const apply = (data) => {
      setCount(data.count || 0)
      setDraft(data.count || 0)
      setLastUpdated(data.lastUpdated || null)
      setUpdatedBy(data.updatedBy || null)
    }

    setLoading(true)
    getPeopleCount(storeId)
      .then((data) => !cancelled && apply(data))
      .catch((error) => {
        console.error('Error loading people count:', error)
        if (!cancelled) apply({})
      })
      .finally(() => !cancelled && setLoading(false))

    const poll = setInterval(async () => {
      const now = latest.current
      // Skip while saving to avoid overwriting the visitor's own change.
      if (now.saving) return
      try {
        const data = await getPeopleCount(storeId)
        if (cancelled) return
        const next = data.count || 0
        const newer = data.lastUpdated > now.lastUpdated
        if (next !== now.count || newer) {
          setCount(next)
          // Don't yank the stepper out from under someone mid-edit.
          if (now.draft === now.count || newer) setDraft(next)
        }
        if (data.lastUpdated !== undefined) setLastUpdated(data.lastUpdated)
        if (data.updatedBy !== undefined) setUpdatedBy(data.updatedBy)
      } catch (error) {
        console.debug('Polling error (non-critical):', error)
      }
    }, POLL_INTERVAL)

    return () => {
      cancelled = true
      clearInterval(poll)
    }
  }, [storeId])

  // Save half a second after the last tap on the stepper.
  useEffect(() => {
    if (!user || draft === count || saving || loading) return
    const timer = setTimeout(async () => {
      setSaving(true)
      try {
        const data = await updatePeopleCount(storeId, draft)
        setCount(data.count)
        setDraft(data.count)
        setLastUpdated(data.lastUpdated || null)
        setUpdatedBy(data.updatedBy || null)
      } catch (error) {
        console.error('Error updating people count:', error)
        alert(`Couldn't update the player count. ${error.message || 'Try again in a moment.'}`)
        setDraft(count)
      } finally {
        setSaving(false)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [draft, count, user, saving, loading, storeId])

  const shown = user ? draft : count
  const updated = formatUpdated(lastUpdated)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        {user && (
          <button
            type="button"
            className="icon-btn border border-line-strong"
            onClick={() => setDraft((value) => Math.max(0, value - 1))}
            disabled={saving || draft === 0}
            aria-label="One fewer player"
          >
            <Subtract size={18} />
          </button>
        )}
        <span className="text-4xl font-light text-ink min-w-8 text-center" aria-live="polite">
          {loading ? '–' : shown}
        </span>
        {user && (
          <button
            type="button"
            className="icon-btn border border-line-strong"
            onClick={() => setDraft((value) => value + 1)}
            disabled={saving}
            aria-label="One more player"
          >
            <Add size={18} />
          </button>
        )}
        <span className="flex items-center gap-1.5 text-sm text-muted">
          <span className="live-dot" data-live={shown > 0} data-state={shown > 0 ? 'open' : 'closed'} aria-hidden="true" />
          playing now
        </span>
      </div>

      {updated && updatedBy ? (
        <p className="flex items-center gap-2 text-sm text-muted">
          {updatedBy.avatar && (
            <img src={updatedBy.avatar} alt="" className="w-5 h-5 rounded-full object-cover" onError={(event) => event.target.remove()} />
          )}
          <span>
            Updated {updated} by {updatedBy.username || 'a player'}
          </span>
        </p>
      ) : (
        !loading && <p className="text-sm text-muted">No one has reported a count yet.</p>
      )}

      {!user && (
        <p className="text-sm text-muted">
          At the arcade?{' '}
          <button type="button" onClick={loginWithDiscord} className="text-brand-text font-medium hover:underline">
            Sign in with Discord
          </button>{' '}
          to update the count for everyone.
        </p>
      )}
    </div>
  )
}

export default PlayerCount
