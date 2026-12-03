import { ChevronDown, Close, LocationCurrent, Search } from '@carbon/icons-react'
import { uniqueStates, totals } from '../lib/locations'
import { getStateName, groupStates } from '../utils/stateNames'
import { useUserLocation, requestLocation, clearLocation } from '../lib/userLocation'
import { useSession } from '../lib/session'
import { SORT_OPTIONS } from '../hooks/useExploreFilters'

const groupedStates = groupStates(uniqueStates)

const CAB_OPTIONS = [
  { value: '', label: 'Any cabinets' },
  { value: '2', label: '2+ cabinets' },
  { value: '3', label: '3+ cabinets' },
  { value: '4', label: '4+ cabinets' },
]

/** A native select dressed as a chip, so it stays accessible and mobile-friendly. */
function SelectChip({ label, value, onChange, active = false, children, ariaLabel }) {
  return (
    <label className="chip relative has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-text has-[:focus-visible]:outline-offset-2" data-active={active}>
      <span>{label}</span>
      <ChevronDown size={14} aria-hidden="true" />
      <select
        value={value}
        onChange={onChange}
        aria-label={ariaLabel}
        className="absolute inset-0 w-full h-full opacity-0 appearance-none"
      >
        {children}
      </select>
    </label>
  )
}

function NearMeButton() {
  const { status } = useUserLocation()
  const active = status === 'ready'
  const locating = status === 'locating'
  const failed = status === 'denied' || status === 'unavailable'

  return (
    <button
      type="button"
      className="chip"
      aria-pressed={active}
      disabled={locating}
      onClick={() => (active ? clearLocation() : requestLocation())}
      title={
        status === 'denied'
          ? 'Location is blocked for this site. Allow it in your browser settings to use Near me.'
          : status === 'unavailable'
            ? "Couldn't get your location. Try again."
            : active
              ? 'Stop using my location'
              : 'Sort by distance from me'
      }
    >
      <LocationCurrent size={16} />
      {locating ? 'Locating…' : failed ? 'Location unavailable' : 'Near me'}
    </button>
  )
}

/**
 * Search and filters for the map and the list. One bar, the same controls in
 * both views.
 */
function ExploreBar({ explore, showSort = false, className = '' }) {
  const { filters, sort, results, update, toggleState, clear, activeCount } = explore
  const { user } = useSession()
  const { coords } = useUserLocation()

  const stateLabel =
    filters.states.length === 0
      ? 'State or province'
      : 'Add another'

  const count = results.length
  const countLabel = `${count} ${count === 1 ? 'arcade' : 'arcades'}`

  return (
    <div className={`bg-surface border-b border-line ${className}`}>
      <div className="flex flex-col md:flex-row md:items-center gap-2 px-2 py-2">
        <div className="flex items-center gap-2 md:w-80 md:shrink-0">
          <label className="relative flex-1 min-w-0">
            <span className="sr-only">Search arcades</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
            <input
              type="search"
              value={filters.query}
              onChange={(event) => update({ query: event.target.value })}
              placeholder="Search by arcade, city or state"
              autoComplete="off"
              enterKeyHint="search"
              className="w-full h-9 pl-9 pr-9 rounded-full bg-sunken text-base md:text-[0.9375rem] text-ink placeholder:text-muted border border-transparent focus:border-line-strong focus:bg-surface focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => update({ query: '' })}
                aria-label="Clear search"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-ink hover:bg-surface"
              >
                <Close size={16} />
              </button>
            )}
          </label>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none -mx-2 px-2 md:mx-0 md:px-0 md:flex-1 py-0.5">
          <NearMeButton />

          <button
            type="button"
            className="chip"
            aria-pressed={filters.openNow}
            onClick={() => update({ openNow: !filters.openNow })}
          >
            Open now
          </button>

          {totals.recent > 0 && (
            <button
              type="button"
              className="chip"
              aria-pressed={filters.newOnly}
              onClick={() => update({ newOnly: !filters.newOnly })}
              title="Arcades that got maimai recently"
            >
              New
              <span className={filters.newOnly ? 'opacity-70' : 'text-coral-text font-medium'}>{totals.recent}</span>
            </button>
          )}

          {user && (
            <button
              type="button"
              className="chip"
              aria-pressed={filters.savedOnly}
              onClick={() => update({ savedOnly: !filters.savedOnly })}
            >
              Saved
            </button>
          )}

          <SelectChip
            label={CAB_OPTIONS.find((option) => option.value === String(filters.minCabs ?? ''))?.label}
            value={String(filters.minCabs ?? '')}
            onChange={(event) => update({ minCabs: event.target.value || null })}
            active={filters.minCabs !== null}
            ariaLabel="Minimum number of cabinets"
          >
            {CAB_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectChip>

          {filters.states.map((code) => (
            <button
              key={code}
              type="button"
              className="chip"
              data-active="true"
              onClick={() => toggleState(code)}
              aria-label={`Remove ${getStateName(code)} filter`}
            >
              {getStateName(code)}
              <Close size={14} aria-hidden="true" />
            </button>
          ))}

          <SelectChip
            label={stateLabel}
            value=""
            onChange={(event) => event.target.value && toggleState(event.target.value)}
            ariaLabel="Filter by state or province"
          >
            <option value="">{stateLabel}</option>
            {groupedStates.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.states.map((code) => (
                  <option key={code} value={code} disabled={filters.states.includes(code)}>
                    {getStateName(code)}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectChip>

          {showSort && (
            <SelectChip
              label={`Sort: ${SORT_OPTIONS.find((option) => option.value === sort)?.label}`}
              value={sort}
              onChange={(event) => {
                const value = event.target.value
                // Sorting by distance needs a position first.
                if (value === 'nearest' && !coords) requestLocation()
                update({ sort: value })
              }}
              ariaLabel="Sort arcades"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </SelectChip>
          )}

          {activeCount > 0 && (
            <button
              type="button"
              onClick={clear}
              className="shrink-0 h-8 px-2 text-sm text-brand-text font-medium rounded-full hover:underline"
            >
              Clear all
            </button>
          )}

          <span className="ml-auto pl-2 shrink-0 text-sm text-muted" aria-live="polite">
            {countLabel}
          </span>
        </div>
      </div>
    </div>
  )
}

export default ExploreBar
