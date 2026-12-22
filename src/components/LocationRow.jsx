import { Link } from 'react-router-dom'
import CabDisc from './CabDisc'
import StatusLine from './StatusLine'
import { formatDistance } from '../lib/locations'

/**
 * One arcade as a scannable row: cabinet disc, name, place, and whether it's
 * open. Used by the list, the Saved menu and "Nearby" on arcade pages.
 */
function LocationRow({ location, status, km = null, extra = null, onNavigate, className = '' }) {
  const distance = formatDistance(km)

  const body = (
    <>
      <CabDisc location={location} className="mt-0.5" />
      <span className="min-w-0 flex-1 flex flex-col gap-0.5">
        <span className="flex items-start justify-between gap-3">
          <span className="text-base font-medium leading-snug text-ink">{location.name}</span>
          {distance && <span className="shrink-0 text-sm text-muted pt-px">{distance}</span>}
        </span>
        <span className="text-sm text-muted">
          {location.city}, {location.stateName}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusLine location={location} status={status} quiet />
          {location.isNew && <span className="tag tag-new">New</span>}
          {extra}
        </span>
      </span>
    </>
  )

  const base = `flex items-start gap-3 p-4 text-left ${className}`

  if (location.isPrivate) {
    return <div className={`${base} opacity-60`}>{body}</div>
  }

  return (
    <Link
      to={`/location/${location.storeid}`}
      onClick={onNavigate}
      className={`${base} transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:-outline-offset-2`}
    >
      {body}
    </Link>
  )
}

export default LocationRow
