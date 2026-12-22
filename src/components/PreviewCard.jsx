import { Link } from 'react-router-dom'
import { Close } from '@carbon/icons-react'
import CabDisc from './CabDisc'
import StatusLine from './StatusLine'
import SaveButton from './SaveButton'
import { directionsUrl, formatDistance } from '../lib/locations'
import { usePlayerCount } from '../hooks/usePlayerCount'

/**
 * What you see when you pick an arcade on the map: enough to decide whether
 * to go, and the three things you might do next.
 */
function PreviewCard({ location, status, km, onClose }) {
  const players = usePlayerCount(location.storeid, location.active && !location.isPrivate && location.hasStoreId)
  const distance = formatDistance(km)
  const cabs =
    location.cabs == null
      ? 'Cabinet count not confirmed'
      : `${location.cabs} ${location.cabs === 1 ? 'cabinet' : 'cabinets'}`

  return (
    <article className="rise-in bg-raised border border-line shadow-float" aria-label={location.name}>
      <div className="flex items-start gap-3 p-4">
        <CabDisc location={location} size="2.75rem" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-medium leading-snug text-ink">{location.name}</h2>
          <p className="text-sm text-muted flex flex-wrap gap-x-3">
            <span>
              {location.city}, {location.stateName}
            </span>
            {distance && <span>{distance} away</span>}
          </p>
        </div>
        <button type="button" onClick={onClose} className="icon-btn -mt-1.5 -mr-2" aria-label="Close preview">
          <Close size={20} />
        </button>
      </div>

      <div className="px-4 pb-4 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <StatusLine location={location} status={status} />
        <span className="text-sm text-muted">{cabs}</span>
        {players?.count > 0 && (
          <span className="inline-flex items-center gap-1.5 text-sm text-ink">
            <span className="live-dot" data-live="true" aria-hidden="true" />
            {players.count} playing now
          </span>
        )}
        {location.isNew && <span className="tag tag-new">New</span>}
      </div>

      {!location.isPrivate && (
        <div className="flex items-center gap-2 p-3 border-t border-line">
          <Link to={`/location/${location.storeid}`} className="btn btn-primary flex-1">
            See hours and details
          </Link>
          <a href={directionsUrl(location)} target="_blank" rel="noopener noreferrer" className="btn">
            Directions
          </a>
          {location.hasStoreId && <SaveButton storeId={location.storeid} />}
        </div>
      )}
    </article>
  )
}

export default PreviewCard
