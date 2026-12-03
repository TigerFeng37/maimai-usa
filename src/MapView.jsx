import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import './lib/leafletSmoothWheelZoom'
import './mapStyles.css'
import Navbar from './components/Navbar'
import ExploreBar from './components/ExploreBar'
import MapTiles from './components/MapTiles'
import PreviewCard from './components/PreviewCard'
import WelcomeCard from './components/WelcomeCard'
import { useExploreFilters } from './hooks/useExploreFilters'
import { getLocation, nearestTo, distanceKm } from './lib/locations'
import { useUserLocation } from './lib/userLocation'
import { useSession } from './lib/session'

const DEFAULT_MAP_CENTER = [39.8283, -98.5795]
const isWide = () => typeof window !== 'undefined' && window.innerWidth >= 768
const DEFAULT_MAP_ZOOM = isWide() ? 5 : 3
// Every arcade is in North America, so keep the map from wandering off it.
const MAP_BOUNDS = [
  [-30, -179],
  [80, -40],
]
// The lower 48 plus southern Canada: the opening view on every screen size.
const HOME_BOUNDS = L.latLngBounds([24.5, -125], [50, -66.5])
// Room to leave for the card that sits over the bottom of the map on phones.
const CARD_ALLOWANCE = 250
const WELCOME_KEYS = ['welcome-dismissed', 'onboarding-seen']

// Where the visitor left the map, so coming back from an arcade page
// returns them to the same spot with the same arcade selected.
let remembered = null

// Apple Maps–style ease-out for map transitions
function easeOutQuint(t) {
  return 1 - Math.pow(1 - t, 5)
}

function animateMapTo(map, targetCenter, targetZoom, { duration = 1100 } = {}) {
  const startCenter = map.getCenter()
  const startZoom = map.getZoom()
  const endLat = targetCenter.lat ?? targetCenter[0]
  const endLng = targetCenter.lng ?? targetCenter[1]
  const startTime = performance.now()
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  // Cancel any in-flight custom animation
  if (map._easeAnimFrame) {
    cancelAnimationFrame(map._easeAnimFrame)
    map._easeAnimFrame = null
  }

  if (reduceMotion) {
    map.setView([endLat, endLng], targetZoom, { animate: false })
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration)
      const e = easeOutQuint(t)

      const lat = startCenter.lat + (endLat - startCenter.lat) * e
      const lng = startCenter.lng + (endLng - startCenter.lng) * e
      const zoom = startZoom + (targetZoom - startZoom) * e

      map.setView([lat, lng], zoom, { animate: false })

      if (t < 1) {
        map._easeAnimFrame = requestAnimationFrame(step)
      } else {
        map._easeAnimFrame = null
        resolve()
      }
    }

    map._easeAnimFrame = requestAnimationFrame(step)
  })
}

// Centre and zoom that fit `bounds`, optionally keeping clear of a card
// covering the bottom of the map.
function boundsView(map, bounds, { padding = [56, 56], maxZoom = 10, bottomInset = 0 } = {}) {
  const zoom = Math.max(
    map.getMinZoom(),
    Math.min(map.getBoundsZoom(bounds, false, L.point(padding[0] * 2, padding[1] * 2 + bottomInset)), maxZoom)
  )
  if (!bottomInset) return { center: bounds.getCenter(), zoom }
  const shifted = map.project(bounds.getCenter(), zoom).add([0, bottomInset / 2])
  return { center: map.unproject(shifted, zoom), zoom }
}

function homeView(map, withCard) {
  return boundsView(map, HOME_BOUNDS, {
    padding: [12, 12],
    maxZoom: 6,
    bottomInset: withCard && !isWide() ? CARD_ALLOWANCE : 0,
  })
}

// Pins grow with zoom. Below 20px there's no room for the cabinet count,
// so they fall back to plain dots.
function pinSize(zoom) {
  return Math.max(13, Math.min(32, Math.round(22 * Math.pow(1.2, zoom - 5))))
}

const iconCache = new Map()

function pinIcon(location, size, selected) {
  const shown = selected ? Math.max(size, 26) : size
  const count = location.cabs ?? '?'
  const label = shown >= 20 ? count : ''
  const state = location.active ? 'active' : 'soon'
  const key = `${state}-${label}-${shown}-${selected}-${location.isNew}`
  let icon = iconCache.get(key)
  if (!icon) {
    icon = L.divIcon({
      className: 'pin-wrap',
      html: `<div class="pin" data-state="${state}" data-new="${location.isNew}" data-selected="${selected}" style="font-size:${Math.round(shown * 0.46)}px">${label}</div>`,
      iconSize: [shown, shown],
      iconAnchor: [shown / 2, shown / 2],
    })
    iconCache.set(key, icon)
  }
  return icon
}

const youIcon = L.divIcon({
  className: 'pin-wrap',
  html: '<div class="you-pin"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

// Remembers the view and reports the pin size bucket as the map moves.
function MapEvents({ onSize, onBackgroundClick }) {
  const sizeRef = useRef(null)
  const map = useMapEvents({
    zoomend: () => {
      const next = pinSize(map.getZoom())
      if (sizeRef.current !== next) {
        sizeRef.current = next
        onSize(next)
      }
    },
    moveend: () => {
      const center = map.getCenter()
      remembered = { ...remembered, center: [center.lat, center.lng], zoom: map.getZoom() }
    },
    click: onBackgroundClick,
  })
  return null
}

/**
 * Moves the map in response to what the visitor does elsewhere on the page:
 * filtering frames the results, "Near me" frames the closest arcades, and a
 * signed-in visitor's first look starts at their first saved arcade.
 */
function MapDirector({ results, filterKey, hasFilters, coords, onSelect, restored, cardShown }) {
  const map = useMap()
  const { favorites } = useSession()
  const lastKey = useRef(null)
  const lastCoords = useRef(coords)
  const touched = useRef(restored)
  const resultsRef = useRef(results)
  resultsRef.current = results

  // Once the visitor has moved the map themselves, stop repositioning it for them.
  useEffect(() => {
    const container = map.getContainer()
    const markTouched = () => {
      touched.current = true
    }
    const events = ['pointerdown', 'wheel', 'keydown']
    events.forEach((name) => container.addEventListener(name, markTouched, { passive: true }))
    return () => events.forEach((name) => container.removeEventListener(name, markTouched))
  }, [map])

  const frameResults = useCallback(
    (animate) => {
      const points = resultsRef.current
        .filter(({ location }) => location.hasCoords)
        .map(({ location }) => [location.lat, location.lng])
      if (!points.length) return
      const { center, zoom } = boundsView(map, L.latLngBounds(points), {
        maxZoom: points.length === 1 ? 12 : 10,
        bottomInset: isWide() ? 0 : CARD_ALLOWANCE,
      })
      if (animate) animateMapTo(map, center, zoom)
      else map.setView(center, zoom, { animate: false })
      if (points.length === 1) onSelect(resultsRef.current.find(({ location }) => location.hasCoords).location.storeid)
    },
    [map, onSelect]
  )

  const frameNearby = useCallback(
    (point, animate) => {
      const nearest = nearestTo(point, { limit: 3 })
      if (!nearest.length) return
      const bounds = L.latLngBounds([
        [point.lat, point.lng],
        ...nearest.map(({ location }) => [location.lat, location.lng]),
      ])
      const { center, zoom } = boundsView(map, bounds, {
        padding: isWide() ? [72, 72] : [40, 40],
        maxZoom: 12,
        bottomInset: isWide() ? 0 : CARD_ALLOWANCE,
      })
      if (animate) animateMapTo(map, center, zoom)
      else map.setView(center, zoom, { animate: false })
      onSelect(nearest[0].location.storeid)
    },
    [map, onSelect]
  )

  // Filters changed: frame what's left, or go home when they're cleared.
  useEffect(() => {
    if (lastKey.current === null) {
      lastKey.current = filterKey
      if (restored) return
      if (hasFilters) frameResults(false)
      else if (coords) frameNearby(coords, false)
      else {
        const home = homeView(map, cardShown)
        map.setView(home.center, home.zoom, { animate: false })
      }
      return
    }
    if (lastKey.current === filterKey) return
    lastKey.current = filterKey
    const timer = setTimeout(() => {
      touched.current = true
      if (hasFilters) frameResults(true)
      else if (coords) frameNearby(coords, true)
      else {
        const home = homeView(map, false)
        animateMapTo(map, home.center, home.zoom)
      }
    }, 350)
    return () => clearTimeout(timer)
    // Only the filter signature should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey])

  // "Near me" was switched on or off.
  useEffect(() => {
    if (lastCoords.current === coords) return
    lastCoords.current = coords
    touched.current = true
    if (coords) frameNearby(coords, true)
  }, [coords, frameNearby])

  // Signed-in visitors start at their first saved arcade, unless they've
  // already gone somewhere.
  useEffect(() => {
    if (touched.current || hasFilters || coords || !favorites.length) return
    const first = favorites.map(getLocation).find((loc) => loc?.hasCoords)
    if (!first) return
    touched.current = true
    map.setView([first.lat, first.lng], isWide() ? 12 : 11, { animate: false })
  }, [favorites, hasFilters, coords, map])

  useEffect(
    () => () => {
      if (map._easeAnimFrame) {
        cancelAnimationFrame(map._easeAnimFrame)
        map._easeAnimFrame = null
      }
    },
    [map]
  )

  return null
}

function MapView() {
  const explore = useExploreFilters()
  const { results, statuses, activeCount, search } = explore
  const { coords } = useUserLocation()
  const restored = useRef(remembered).current
  const [size, setSize] = useState(pinSize(restored?.zoom ?? DEFAULT_MAP_ZOOM))
  const [selectedId, setSelectedId] = useState(restored?.selectedId ?? null)
  const [welcome, setWelcome] = useState(() => !WELCOME_KEYS.some((key) => localStorage.getItem(key)))

  const dismissWelcome = useCallback(() => {
    localStorage.setItem(WELCOME_KEYS[0], 'true')
    setWelcome(false)
  }, [])

  const select = useCallback(
    (storeId) => {
      setSelectedId(storeId)
      remembered = { ...remembered, selectedId: storeId }
      if (storeId) dismissWelcome()
    },
    [dismissWelcome]
  )

  const markers = useMemo(() => results.filter(({ location }) => location.hasCoords), [results])
  // A preview only makes sense while its arcade is still among the results.
  const selected =
    selectedId && markers.some(({ location }) => location.storeid === selectedId) ? getLocation(selectedId) : null

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      <Navbar currentView="map" />
      <ExploreBar explore={explore} />

      <div className="relative flex-1 min-h-0">
        <MapContainer
          center={restored?.center ?? DEFAULT_MAP_CENTER}
          zoom={restored?.zoom ?? DEFAULT_MAP_ZOOM}
          minZoom={3}
          maxBounds={MAP_BOUNDS}
          maxBoundsViscosity={0.8}
          attributionControl={false}
          zoomControl={false}
          scrollWheelZoom={false}
          smoothWheelZoom
          smoothSensitivity={1.5}
          zoomSnap={0}
          zoomDelta={0.5}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <MapTiles />
          {isWide() && <ZoomControl position="bottomright" />}
          <MapEvents onSize={setSize} onBackgroundClick={() => select(null)} />
          <MapDirector
            results={results}
            filterKey={search}
            hasFilters={activeCount > 0}
            coords={coords}
            onSelect={select}
            restored={Boolean(restored)}
            cardShown={welcome}
          />
          {coords && (
            <Marker position={[coords.lat, coords.lng]} icon={youIcon} interactive={false} keyboard={false} zIndexOffset={-100} />
          )}
          {markers.map(({ location }) => {
            const isSelected = location.storeid === selected?.storeid
            return (
              <Marker
                key={location.storeid}
                position={[location.lat, location.lng]}
                icon={pinIcon(location, size, isSelected)}
                zIndexOffset={isSelected ? 1000 : location.active ? 0 : -50}
                title={location.name}
                alt={location.name}
                eventHandlers={{ click: () => select(location.storeid) }}
              />
            )
          })}
        </MapContainer>

        {/* Welcome and arcade previews share one slot: bottom on phones, top-left on wider screens. */}
        <div className="absolute z-[500] left-2 right-2 bottom-2 md:left-3 md:right-auto md:top-3 md:bottom-auto md:w-[23rem] pointer-events-none [&>*]:pointer-events-auto">
          {selected ? (
            <PreviewCard
              key={selected.storeid}
              location={selected}
              status={statuses.get(selected.storeid)}
              km={coords && selected.hasCoords ? distanceKm(coords, selected) : null}
              onClose={() => select(null)}
            />
          ) : welcome ? (
            <WelcomeCard onDismiss={dismissWelcome} />
          ) : null}
        </div>

        {results.length === 0 && (
          <div className="absolute z-[500] inset-x-2 top-3 mx-auto w-fit max-w-full bg-raised border border-line shadow-float px-4 py-3 flex items-center gap-3">
            <span className="text-sm text-ink">No arcades match your search.</span>
            <button type="button" className="btn btn-sm" onClick={explore.clear}>
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default MapView
