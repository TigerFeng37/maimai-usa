import Navbar from './components/Navbar'
import ExploreBar from './components/ExploreBar'
import LocationRow from './components/LocationRow'
import { useExploreFilters } from './hooks/useExploreFilters'

function ListView() {
  const explore = useExploreFilters()
  const { results, clear, activeCount } = explore

  return (
    <div className="flex-1 flex flex-col">
      <div className="sticky top-0 z-[1000]">
        <Navbar currentView="list" />
        <ExploreBar explore={explore} showSort />
      </div>

      {results.length === 0 ? (
        <div className="flex-1 flex flex-col items-start justify-center gap-3 px-6 py-16 max-w-md mx-auto">
          <h2 className="text-2xl text-ink">No arcades match</h2>
          <p className="text-muted leading-relaxed">
            Try a city, a state or an arcade name, or loosen the filters. Know of a cabinet that
            isn't listed? Tell us in the GekiChuMai Discord, linked below.
          </p>
          {activeCount > 0 && (
            <button type="button" className="btn btn-primary" onClick={clear}>
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 border-b border-line -mb-px overflow-hidden">
          {results.map(({ location, status, km }) => (
            <li key={location.storeid} className="border-b border-r border-line -mr-px flex">
              <LocationRow location={location} status={status} km={km} className="flex-1 sm:min-h-28" />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default ListView
