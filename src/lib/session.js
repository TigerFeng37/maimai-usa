import { useEffect, useSyncExternalStore } from 'react'
import { getCurrentUser } from '../utils/authApi'
import { getFavorites, addFavorite, removeFavorite } from '../utils/favoritesApi'

// Signed-in user and their saved arcades, loaded once and shared by every
// component instead of each bookmark button fetching its own copy.
let state = { user: null, userLoaded: false, favorites: [], favoritesLoaded: false }
const listeners = new Set()
let started = false

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

async function refreshFavorites() {
  if (!state.user) {
    setState({ favorites: [], favoritesLoaded: true })
    return
  }
  const ids = await getFavorites()
  setState({ favorites: ids.map(String), favoritesLoaded: true })
}

async function start() {
  if (started) return
  started = true
  const user = await getCurrentUser().catch(() => null)
  setState({ user, userLoaded: true })
  await refreshFavorites()
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useSession() {
  const snapshot = useSyncExternalStore(subscribe, () => state)
  useEffect(() => {
    start()
  }, [])
  return snapshot
}

export function isSaved(storeId) {
  return state.favorites.includes(String(storeId))
}

/** Save or unsave an arcade. Updates immediately and rolls back on failure. */
export async function toggleSaved(storeId) {
  const id = String(storeId)
  const before = state.favorites
  const saving = !before.includes(id)
  setState({ favorites: saving ? [...before, id] : before.filter((item) => item !== id) })
  try {
    const next = saving ? await addFavorite(id) : await removeFavorite(id)
    setState({ favorites: next.map(String) })
    return saving
  } catch (error) {
    setState({ favorites: before })
    throw error
  }
}
