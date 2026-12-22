import raw from '../r1index-geocoded.json'
import { isRecentLocation } from '../utils/recentLocations'
import { getStateName } from '../utils/stateNames'

// One normalised view of the location data, shared by every screen.
// The source JSON mixes numbers, numeric strings, "TBD" and "N/A" for
// cab_count, and uses sentinel strings for missing codes and indexes.
function normalise(loc) {
  const cabs = Number.parseInt(loc.cab_count, 10)
  const stateName = getStateName(loc.state)
  // A few "coming soon" venues have no store ID yet. Give them a stable
  // stand-in so they still get a page, minus the community features.
  const slug = `${loc.name}-${loc.city}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return {
    ...loc,
    storeid: loc.storeid ? String(loc.storeid) : slug,
    hasStoreId: Boolean(loc.storeid),
    cabs: Number.isFinite(cabs) ? cabs : null,
    code: loc.code && loc.code !== 'N/A' ? loc.code : null,
    index: loc.index && loc.index !== '-' ? loc.index : null,
    isPrivate: loc.code === 'Private',
    isNew: isRecentLocation(loc.storeid),
    stateName,
    hasCoords: loc.lat != null && loc.lng != null,
    searchText: [loc.name, loc.city, loc.state, stateName, loc.code, loc.address]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
  }
}

export const locations = raw.map(normalise)

const byId = new Map(locations.map((loc) => [String(loc.storeid), loc]))

export function getLocation(storeId) {
  return byId.get(String(storeId)) || null
}

export const uniqueStates = [...new Set(locations.map((loc) => loc.state))].sort()

export const totals = {
  arcades: locations.filter((loc) => loc.active).length,
  cabinets: locations.reduce((sum, loc) => sum + (loc.active && loc.cabs ? loc.cabs : 0), 0),
  comingSoon: locations.filter((loc) => !loc.active).length,
  regions: uniqueStates.length,
  recent: locations.filter((loc) => loc.isNew).length,
}

const EARTH_RADIUS_KM = 6371

export function distanceKm(a, b) {
  if (!a || !b) return null
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

// Miles for US visitors, kilometres for everyone else.
const useMiles =
  typeof navigator !== 'undefined' && /-(US|LR|MM)$/i.test(navigator.language || 'en-US')

export function formatDistance(km) {
  if (km == null) return null
  const value = useMiles ? km * 0.621371 : km
  const unit = useMiles ? 'mi' : 'km'
  if (value < 10) return `${value.toFixed(1)} ${unit}`
  return `${Math.round(value).toLocaleString()} ${unit}`
}

export function nearestTo(point, { limit = 3, excludeId = null, activeOnly = true } = {}) {
  if (!point) return []
  return locations
    .filter(
      (loc) =>
        loc.hasCoords &&
        !loc.isPrivate &&
        (!activeOnly || loc.active) &&
        String(loc.storeid) !== String(excludeId)
    )
    .map((loc) => ({ location: loc, km: distanceKm(point, loc) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, limit)
}

export function directionsUrl(loc) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(loc.address)}`
}
