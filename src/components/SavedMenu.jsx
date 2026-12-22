import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bookmark } from '@carbon/icons-react'
import { getPosts } from '../utils/forumApi'
import { getPeopleCount } from '../utils/peopleCountApi'
import { getOpenStatus } from '../utils/hoursUtils'
import { getLocation } from '../lib/locations'
import { useSession } from '../lib/session'
import { DiscordSignIn } from './AuthButton'
import LocationRow from './LocationRow'

const viewedKey = (storeId) => `lastViewedPost_${storeId}`

function lastViewed(storeId) {
  const stamp = localStorage.getItem(viewedKey(storeId))
  return stamp ? new Date(stamp).getTime() : 0
}

function markViewed(storeId, post) {
  if (post?.createdAt) {
    localStorage.setItem(viewedKey(storeId), new Date(post.createdAt).toISOString())
  }
}

/**
 * Saved arcades, one tap from anywhere. For signed-out visitors the same
 * button explains what saving gets you, so the feature is discoverable
 * before you have an account.
 */
function SavedMenu() {
  const { user, userLoaded, favorites } = useSession()
  const route = useLocation()
  const [open, setOpen] = useState(false)
  const [latestPosts, setLatestPosts] = useState({})
  const [playerCounts, setPlayerCounts] = useState({})
  const [viewedTick, setViewedTick] = useState(0)
  const rootRef = useRef(null)

  const saved = useMemo(() => favorites.map(getLocation).filter(Boolean), [favorites])

  const loadActivity = useCallback(async () => {
    if (!saved.length) return
    const posts = {}
    const counts = {}
    await Promise.all(
      saved.map(async (loc) => {
        try {
          const data = await getPosts({ storeId: loc.storeid, limit: 1 })
          if (data.posts?.length) posts[loc.storeid] = data.posts[0]
        } catch (error) {
          console.debug('Could not load latest report:', error)
        }
        try {
          const data = await getPeopleCount(loc.storeid)
          counts[loc.storeid] = data.count || 0
        } catch (error) {
          console.debug('Could not load player count:', error)
        }
      })
    )
    setLatestPosts(posts)
    setPlayerCounts((previous) => ({ ...previous, ...counts }))
  }, [saved])

  useEffect(() => {
    if (user) loadActivity()
  }, [user, loadActivity])

  // Keep player counts fresh while the menu is open.
  useEffect(() => {
    if (!open || !user) return
    const timer = setInterval(loadActivity, 30000)
    return () => clearInterval(timer)
  }, [open, user, loadActivity])

  // Other components (the save button) can ask for this menu.
  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener('open-saved', show)
    return () => window.removeEventListener('open-saved', show)
  }, [])

  useEffect(() => {
    setOpen(false)
  }, [route.pathname])

  useEffect(() => {
    if (!open) return
    const onPointer = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    // Wait a tick so the click that opened the menu doesn't close it again.
    const timer = setTimeout(() => document.addEventListener('pointerdown', onPointer), 0)
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const unread = useMemo(
    () =>
      saved.filter((loc) => {
        const post = latestPosts[loc.storeid]
        return post && new Date(post.createdAt).getTime() > lastViewed(loc.storeid)
      }),
    // viewedTick forces a recount after a report is marked as seen
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saved, latestPosts, viewedTick]
  )
  const unreadIds = new Set(unread.map((loc) => loc.storeid))
  const now = new Date()

  return (
    <div ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="chip relative border-transparent px-2.5 sm:px-3"
        data-active={open}
      >
        <Bookmark size={16} />
        <span className="hidden sm:inline">Saved</span>
        {unread.length > 0 && (
          <span
            className="min-w-4 h-4 px-1 rounded-full bg-coral text-white text-[0.6875rem] font-semibold flex items-center justify-center"
            aria-label={`${unread.length} new ${unread.length === 1 ? 'report' : 'reports'}`}
          >
            {unread.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Saved arcades"
          className="rise-in absolute right-2 top-full mt-2 w-[min(24rem,calc(100vw-1rem))] max-h-[70dvh] overflow-y-auto bg-raised border border-line shadow-float"
        >
          {!userLoaded ? (
            <p className="p-5 text-sm text-muted">Loading…</p>
          ) : !user ? (
            <div className="p-5 flex flex-col items-start gap-3">
              <h2 className="text-lg font-medium text-ink">Keep your arcades one tap away</h2>
              <p className="text-sm text-muted leading-relaxed">
                Save the arcades you play at to see today's hours, how many people are playing and
                new cabinet reports at a glance. Signing in also lets you update player counts.
              </p>
              <DiscordSignIn label="Sign in with Discord" />
            </div>
          ) : saved.length === 0 ? (
            <div className="p-5 flex flex-col gap-2">
              <h2 className="text-lg font-medium text-ink">Nothing saved yet</h2>
              <p className="text-sm text-muted leading-relaxed">
                Tap the bookmark on any arcade to keep it here with its hours and live player count.
              </p>
            </div>
          ) : (
            <>
              <h2 className="px-4 pt-4 pb-2 text-sm font-medium text-muted">Saved arcades</h2>
              <ul className="divide-y divide-line border-t border-line">
                {saved.map((loc) => {
                  const players = playerCounts[loc.storeid]
                  return (
                    <li key={loc.storeid}>
                      <LocationRow
                        location={loc}
                        status={getOpenStatus(loc, now)}
                        onNavigate={() => {
                          markViewed(loc.storeid, latestPosts[loc.storeid])
                          setViewedTick((tick) => tick + 1)
                        }}
                        extra={
                          <>
                            {loc.active && players > 0 && (
                              <span className="text-sm text-muted">{players} playing now</span>
                            )}
                            {unreadIds.has(loc.storeid) && <span className="tag tag-new">New report</span>}
                          </>
                        }
                      />
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default SavedMenu
