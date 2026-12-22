import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, List, Map as MapIcon } from '@carbon/icons-react'
import AuthButton from './AuthButton'
import SavedMenu from './SavedMenu'

function ViewSwitch({ current }) {
  const { search } = useLocation()
  const views = [
    { id: 'map', label: 'Map', icon: MapIcon },
    { id: 'list', label: 'List', icon: List },
  ]

  return (
    <nav aria-label="View" className="flex items-center p-0.5 rounded-full bg-sunken">
      {views.map((view) => {
        const { id, label } = view
        const Icon = view.icon
        const active = current === id
        return (
          <Link
            key={id}
            to={{ pathname: `/${id}`, search }}
            aria-current={active ? 'page' : undefined}
            aria-label={label}
            className={`flex items-center gap-1.5 h-7 px-3 rounded-full text-sm transition-colors ${
              active ? 'bg-ink text-surface font-medium' : 'text-muted hover:text-ink'
            }`}
          >
            <Icon size={16} />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function Navbar({ currentView = null, onBack = null }) {
  return (
    <header className="relative z-[1100] h-12 shrink-0 px-2 flex items-center gap-2 bg-surface border-b border-line">
      {onBack && (
        <button type="button" onClick={onBack} className="icon-btn" aria-label="Back">
          <ArrowLeft size={20} />
        </button>
      )}
      <Link to="/map" className="flex items-center gap-1.5 rounded-full pr-2 min-w-0">
        <img src="/kuma.png" alt="" className="w-9 h-9 -mt-1 object-contain shrink-0" />
        <span className="text-base sm:text-lg leading-none text-ink whitespace-nowrap">
          <span className="font-medium">
            Maimai <span className="hidden md:inline">North America</span>
            <span className="md:hidden">NA</span>
          </span>
          <span className="hidden lg:inline font-light text-muted"> Directory</span>
        </span>
      </Link>
      {currentView && <ViewSwitch current={currentView} />}
      <div className="ml-auto flex items-center gap-1">
        <SavedMenu />
        <AuthButton />
      </div>
    </header>
  )
}

export default Navbar
