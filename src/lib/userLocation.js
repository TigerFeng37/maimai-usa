import { useSyncExternalStore } from 'react'

// The visitor's position, used for "Near me" and distances. Kept in memory
// and sessionStorage only: it never goes in the URL or to the server.
const STORAGE_KEY = 'near-me'

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY))
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lng)) return saved
  } catch {
    // ignore unreadable storage
  }
  return null
}

const restored = typeof window !== 'undefined' ? restore() : null

// status: 'idle' | 'locating' | 'ready' | 'denied' | 'unavailable'
let state = { status: restored ? 'ready' : 'idle', coords: restored }
const listeners = new Set()

function setState(next) {
  state = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useUserLocation() {
  return useSyncExternalStore(subscribe, () => state)
}

/** Ask the browser for the visitor's position. Resolves with coords or null. */
export function requestLocation() {
  if (!('geolocation' in navigator)) {
    setState({ status: 'unavailable', coords: null })
    return Promise.resolve(null)
  }
  setState({ status: 'locating', coords: state.coords })
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = { lat: position.coords.latitude, lng: position.coords.longitude }
        try {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(coords))
        } catch {
          // storage full or blocked; the in-memory copy still works
        }
        setState({ status: 'ready', coords })
        resolve(coords)
      },
      (error) => {
        setState({
          status: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable',
          coords: null,
        })
        resolve(null)
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 }
    )
  })
}

export function clearLocation() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // nothing to clear
  }
  setState({ status: 'idle', coords: null })
}
