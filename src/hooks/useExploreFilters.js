import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { locations, distanceKm } from '../lib/locations'
import { getOpenStatus } from '../utils/hoursUtils'
import { useUserLocation } from '../lib/userLocation'
import { useSession } from '../lib/session'
import { useNow } from './useNow'

export const SORT_OPTIONS = [
  { value: 'nearest', label: 'Nearest', needsLocation: true },
  { value: 'name', label: 'Name' },
  { value: 'state', label: 'State' },
  { value: 'cabs', label: 'Most cabinets' },
]

const flag = (params, key) => params.get(key) === '1'

function readFilters(params) {
  const cabs = Number.parseInt(params.get('cabs'), 10)
  return {
    query: params.get('q') || '',
    states: (params.get('states') || '').split(',').filter(Boolean),
    minCabs: Number.isFinite(cabs) ? cabs : null,
    openNow: flag(params, 'open'),
    newOnly: flag(params, 'new'),
    savedOnly: flag(params, 'saved'),
    sort: params.get('sort') || null,
  }
}

const compareName = (a, b) => (a.name || '').localeCompare(b.name || '')

/**
 * Search, filters and sort for the map and the list. Everything lives in the
 * URL, so switching views keeps your place and any filtered view is a link
 * you can share.
 */
export function useExploreFilters() {
  const [params, setParams] = useSearchParams()
  const { coords } = useUserLocation()
  const { favorites } = useSession()
  const now = useNow()

  const filters = useMemo(() => readFilters(params), [params])

  const update = useCallback(
    (patch) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          const write = (key, value) => {
            if (value === null || value === undefined || value === '' || value === false) next.delete(key)
            else next.set(key, value === true ? '1' : String(value))
          }
          if ('query' in patch) write('q', patch.query)
          if ('states' in patch) write('states', patch.states.join(','))
          if ('minCabs' in patch) write('cabs', patch.minCabs)
          if ('openNow' in patch) write('open', patch.openNow)
          if ('newOnly' in patch) write('new', patch.newOnly)
          if ('savedOnly' in patch) write('saved', patch.savedOnly)
          if ('sort' in patch) write('sort', patch.sort)
          return next
        },
        { replace: true }
      )
    },
    [setParams]
  )

  const toggleState = useCallback(
    (code) => {
      const states = filters.states.includes(code)
        ? filters.states.filter((item) => item !== code)
        : [...filters.states, code]
      update({ states })
    },
    [filters.states, update]
  )

  const clear = useCallback(() => {
    update({ query: '', states: [], minCabs: null, openNow: false, newOnly: false, savedOnly: false })
  }, [update])

  // Open/closed for every arcade, recomputed once a minute.
  const statuses = useMemo(() => {
    const map = new Map()
    locations.forEach((loc) => map.set(loc.storeid, getOpenStatus(loc, now)))
    return map
  }, [now])

  const sort = filters.sort && (filters.sort !== 'nearest' || coords) ? filters.sort : coords ? 'nearest' : 'name'

  const results = useMemo(() => {
    const terms = filters.query.toLowerCase().split(/\s+/).filter(Boolean)
    const saved = new Set(favorites)

    const matched = locations
      .filter((loc) => {
        if (terms.length && !terms.every((term) => loc.searchText.includes(term))) return false
        if (filters.states.length && !filters.states.includes(loc.state)) return false
        if (filters.minCabs !== null && !(loc.cabs >= filters.minCabs)) return false
        if (filters.openNow && !(loc.active && statuses.get(loc.storeid)?.state === 'open')) return false
        if (filters.newOnly && !loc.isNew) return false
        if (filters.savedOnly && !saved.has(String(loc.storeid))) return false
        return true
      })
      .map((loc) => ({
        location: loc,
        status: statuses.get(loc.storeid),
        km: coords && loc.hasCoords ? distanceKm(coords, loc) : null,
      }))

    return matched.sort((a, b) => {
      // Private venues can't be visited, so they always sink to the bottom.
      if (a.location.isPrivate !== b.location.isPrivate) return a.location.isPrivate ? 1 : -1
      switch (sort) {
        case 'nearest':
          return (a.km ?? Infinity) - (b.km ?? Infinity)
        case 'state':
          return a.location.stateName.localeCompare(b.location.stateName) || compareName(a.location, b.location)
        case 'cabs':
          return (b.location.cabs ?? -1) - (a.location.cabs ?? -1) || compareName(a.location, b.location)
        default:
          // By name, with arcades you can play at today ahead of "coming soon".
          return Number(b.location.active) - Number(a.location.active) || compareName(a.location, b.location)
      }
    })
  }, [filters, statuses, coords, favorites, sort])

  const activeCount =
    (filters.query ? 1 : 0) +
    filters.states.length +
    (filters.minCabs !== null ? 1 : 0) +
    (filters.openNow ? 1 : 0) +
    (filters.newOnly ? 1 : 0) +
    (filters.savedOnly ? 1 : 0)

  return { filters, sort, results, statuses, update, toggleState, clear, activeCount, search: params.toString() }
}
