import { Link } from 'react-router-dom'
import { Close, LocationCurrent } from '@carbon/icons-react'
import { totals } from '../lib/locations'
import { requestLocation, useUserLocation } from '../lib/userLocation'

/**
 * First-visit welcome. It sits where arcade previews appear, says what the
 * site is in one sentence, explains the pins, and offers the fastest way in.
 */
function WelcomeCard({ onDismiss }) {
  const { status } = useUserLocation()

  return (
    <section className="rise-in bg-raised border border-line shadow-float" aria-label="Welcome">
      <div className="p-4 pb-3 flex items-start gap-3">
        <div className="flex-1">
          <h2 className="text-xl font-medium leading-snug text-ink">Find a maimai cabinet near you</h2>
          <p className="mt-1.5 text-sm text-muted leading-relaxed">
            {totals.arcades} arcades to play at across the US and Canada
            {totals.comingSoon > 0 && `, and ${totals.comingSoon} more on the way`}. Check opening hours,
            cabinet reports and how many people are playing before you go.
          </p>
        </div>
        <button type="button" onClick={onDismiss} className="icon-btn -mt-1.5 -mr-2" aria-label="Dismiss welcome">
          <Close size={20} />
        </button>
      </div>

      <ul className="px-4 pb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        <li className="flex items-center gap-2">
          <span className="cab-disc" style={{ '--disc': '1.375rem' }} aria-hidden="true">2</span>
          Cabinets at an arcade
        </li>
        <li className="flex items-center gap-2">
          <span className="cab-disc" data-state="soon" style={{ '--disc': '1.375rem' }} aria-hidden="true" />
          Coming soon
        </li>
      </ul>

      <div className="flex items-center gap-2 p-3 border-t border-line">
        <button
          type="button"
          className="btn btn-primary flex-1"
          disabled={status === 'locating'}
          onClick={async () => {
            await requestLocation()
            onDismiss()
          }}
        >
          <LocationCurrent size={16} />
          {status === 'locating' ? 'Locating…' : 'Use my location'}
        </button>
        <Link to="/list" className="btn" onClick={onDismiss}>
          Browse the list
        </Link>
      </div>
    </section>
  )
}

export default WelcomeCard
