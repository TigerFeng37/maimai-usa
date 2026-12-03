import { useParams, useNavigate, Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { Checkmark, Launch, Phone, Share, WarningAlt } from '@carbon/icons-react'
import './mapStyles.css'
import Navbar from './components/Navbar'
import Forum from './components/Forum'
import MapTiles from './components/MapTiles'
import CabDisc from './components/CabDisc'
import StatusLine from './components/StatusLine'
import SaveButton from './components/SaveButton'
import PlayerCount from './components/PlayerCount'
import ReportDialog from './components/ReportDialog'
import LocationRow from './components/LocationRow'
import { getLocation, nearestTo, distanceKm, formatDistance, directionsUrl } from './lib/locations'
import { getOpenStatus, getLocalDay, parseWeek, DAY_NAMES } from './utils/hoursUtils'
import { useUserLocation } from './lib/userLocation'
import { useNow } from './hooks/useNow'

function detailPin(location) {
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="pin" data-state="${location.active ? 'active' : 'soon'}" style="font-size:14px">${location.cabs ?? '?'}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

function HoursTable({ location }) {
  const week = useMemo(() => parseWeek(location.hours), [location.hours])
  const today = getLocalDay(location)

  if (week.every((entry) => !entry)) {
    return (
      <p className="text-muted">
        Hours aren't listed for this arcade yet. Check with the venue before you go.
      </p>
    )
  }

  return (
    <table className="w-full text-[0.9375rem]">
      <tbody>
        {DAY_NAMES.map((name, day) => {
          const isToday = day === today
          return (
            <tr key={name} className={isToday ? 'text-ink font-medium' : 'text-muted'}>
              <th scope="row" className="py-1.5 pr-4 text-left font-[inherit] whitespace-nowrap">
                {name}
                {isToday && <span className="ml-2 tag bg-brand-wash text-brand-text align-middle">Today</span>}
              </th>
              <td className="py-1.5 text-right whitespace-nowrap">{week[day]?.text || 'Not listed'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function ShareButton({ location }) {
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = window.location.href
    const title = `${location.name} on Maimai North America`
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Sharing was cancelled or isn't available; nothing to do.
    }
  }

  return (
    <button type="button" className="btn" onClick={share}>
      {copied ? <Checkmark size={16} /> : <Share size={16} />}
      {copied ? 'Link copied' : 'Share'}
    </button>
  )
}

function Section({ title, children, className = '' }) {
  return (
    <section className={`p-5 md:p-6 ${className}`}>
      <h2 className="text-sm font-medium text-muted mb-3">{title}</h2>
      {children}
    </section>
  )
}

function DetailView() {
  const { storeId } = useParams()
  const navigate = useNavigate()
  const location = getLocation(storeId)
  const { coords } = useUserLocation()
  const now = useNow()
  const [reporting, setReporting] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [storeId])

  useEffect(() => {
    if (location) document.title = `${location.name} | Maimai North America`
    return () => {
      document.title = 'Maimai North America'
    }
  }, [location])

  const nearby = useMemo(
    () => (location?.hasCoords ? nearestTo(location, { limit: 3, excludeId: location.storeid }) : []),
    [location]
  )

  if (!location) {
    return (
      <div className="flex-1 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-start justify-center gap-3 px-6 py-16 max-w-md mx-auto">
          <h1 className="text-2xl text-ink">We can't find that arcade</h1>
          <p className="text-muted">It may have been removed from the directory, or the link is out of date.</p>
          <Link to="/list" className="btn btn-primary">
            Browse all arcades
          </Link>
        </div>
      </div>
    )
  }

  const status = getOpenStatus(location, now)
  const distance = coords && location.hasCoords ? formatDistance(distanceKm(coords, location)) : null
  const cabsLabel =
    location.cabs == null ? 'Cabinet count not confirmed' : location.cabs === 1 ? 'cabinet' : 'cabinets'

  const handleBack = () => {
    // Go back to wherever they came from; fall back to the map on a direct visit.
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/map')
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="sticky top-0 z-[1000]">
        <Navbar onBack={handleBack} />
      </div>

      <main className="w-full max-w-5xl mx-auto md:px-4 md:py-6">
        <div className="md:border border-line">
          <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            {/* Who, where, and can I play right now */}
            <div className="p-5 md:p-6 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <StatusLine location={location} status={status} className="text-[0.9375rem]" />
                  {location.isNew && <span className="tag tag-new">New</span>}
                </div>
                <h1 className="text-3xl md:text-4xl leading-tight tracking-[-0.01em] text-ink text-balance">
                  {location.name}
                </h1>
                <p className="text-muted flex flex-wrap gap-x-3">
                  <span>
                    {location.city}, {location.stateName}
                  </span>
                  {distance && <span>{distance} away</span>}
                </p>
              </div>

              {!location.isPrivate && (
                <div className="flex flex-wrap gap-2">
                  <a href={directionsUrl(location)} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    Get directions
                  </a>
                  {location.hasStoreId && <SaveButton storeId={location.storeid} withLabel />}
                  <ShareButton location={location} />
                </div>
              )}

              <div className="mt-auto grid grid-cols-1 sm:grid-cols-2 border-t border-line -mx-5 md:-mx-6 -mb-5 md:-mb-6">
                <div className="p-5 md:p-6 flex items-center gap-3 border-b sm:border-b-0 sm:border-r border-line">
                  <CabDisc location={location} size="3.25rem" />
                  <div className="flex flex-col">
                    <span className="text-ink">{location.cabs == null ? cabsLabel : `maimai ${cabsLabel}`}</span>
                    {(location.code || location.index) && (
                      <span className="text-sm text-muted">
                        {[location.code, location.index && `No. ${location.index}`].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-5 md:p-6">
                  {location.active && !location.isPrivate ? (
                    <PlayerCount storeId={location.storeid} />
                  ) : (
                    <p className="text-muted">
                      {location.isPrivate
                        ? 'This venue is not open to the public.'
                        : 'Player counts start once this arcade has maimai up and running.'}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Where it is */}
            <div className="h-56 md:h-auto md:min-h-80 border-t md:border-t-0 md:border-l border-line">
              {location.hasCoords && (
                <MapContainer
                  key={location.storeid}
                  center={[location.lat, location.lng]}
                  zoom={15}
                  scrollWheelZoom={false}
                  attributionControl={false}
                  zoomControl={false}
                  style={{ height: '100%', width: '100%' }}
                  className="z-0"
                >
                  <MapTiles />
                  <Marker position={[location.lat, location.lng]} icon={detailPin(location)} interactive={false} keyboard={false} />
                </MapContainer>
              )}
            </div>
          </div>

          <div className="grid md:grid-cols-2 border-t border-line">
            <Section title="Opening hours" className="md:border-r border-line">
              <HoursTable location={location} />
            </Section>

            <Section title="Address and contact" className="border-t md:border-t-0 border-line">
              <address className="not-italic flex flex-col gap-3 text-[0.9375rem]">
                <span className="text-ink text-lg leading-snug">{location.address}</span>
                {location.phone && (
                  <a href={`tel:${location.phone}`} className="inline-flex items-center gap-2 text-brand-text hover:underline w-fit">
                    <Phone size={16} />
                    {location.phone}
                  </a>
                )}
                {location.website && (
                  <a
                    href={location.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-brand-text hover:underline w-fit max-w-full"
                  >
                    <Launch size={16} className="shrink-0" />
                    <span className="truncate">{location.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</span>
                  </a>
                )}
              </address>
            </Section>
          </div>

          {!location.isPrivate && location.hasStoreId && (
            <div className="border-t border-line">
              <Forum
                storeId={location.storeid}
                locationName={location.name}
                action={
                  <button type="button" className="btn btn-sm" onClick={() => setReporting(true)}>
                    <WarningAlt size={16} />
                    Report an issue
                  </button>
                }
              />
            </div>
          )}

          {nearby.length > 0 && (
            <div className="border-t border-line">
              <h2 className="px-5 md:px-6 pt-5 text-sm font-medium text-muted">Other arcades nearby</h2>
              <ul className="grid md:grid-cols-3 md:divide-x divide-y md:divide-y-0 divide-line mt-2 border-t border-line">
                {nearby.map(({ location: other, km }) => (
                  <li key={other.storeid} className="flex">
                    <LocationRow location={other} status={getOpenStatus(other, now)} km={km} className="flex-1" />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>

      {reporting && <ReportDialog location={location} onClose={() => setReporting(false)} />}
    </div>
  )
}

export default DetailView
