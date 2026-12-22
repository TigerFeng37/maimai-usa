import { useState } from 'react'
import { Bookmark, BookmarkFilled } from '@carbon/icons-react'
import { useSession, toggleSaved } from '../lib/session'

/**
 * Save or unsave an arcade. Visible to everyone: signed-out visitors get the
 * sign-in prompt in the Saved menu instead of a hidden feature.
 */
function SaveButton({ storeId, withLabel = false, className = '' }) {
  const { user, favorites } = useSession()
  const [busy, setBusy] = useState(false)
  const saved = favorites.includes(String(storeId))

  const handleClick = async (event) => {
    event.preventDefault()
    event.stopPropagation()

    if (!user) {
      window.dispatchEvent(new CustomEvent('open-saved'))
      return
    }

    setBusy(true)
    try {
      await toggleSaved(storeId)
    } catch (error) {
      console.error('Error saving arcade:', error)
      alert(`Couldn't update your saved arcades. ${error.message || 'Try again in a moment.'}`)
    } finally {
      setBusy(false)
    }
  }

  const Icon = saved ? BookmarkFilled : Bookmark
  const label = saved ? 'Saved' : 'Save'

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={withLabel ? undefined : saved ? 'Remove from saved' : 'Save this arcade'}
      title={saved ? 'Remove from saved' : 'Save this arcade'}
      className={`${withLabel ? 'btn' : 'icon-btn'} ${className}`}
    >
      <Icon size={withLabel ? 16 : 20} className={saved ? 'text-brand-text' : ''} />
      {withLabel && label}
    </button>
  )
}

export default SaveButton
