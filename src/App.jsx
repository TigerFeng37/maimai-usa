import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import './main.css'
import ListView from './ListView'
import MapView from './MapView'
import DetailView from './DetailView'
import Footer from './components/Footer'
import MaintenancePage from './components/MaintenancePage'

// Toggle this to enable/disable maintenance mode
const MAINTENANCE_MODE = false

function AppContent() {
  const location = useLocation()
  const isMapView = location.pathname === '/map'

  return (
    <div className={`flex flex-col bg-surface text-ink ${isMapView ? 'h-dvh overflow-hidden' : 'min-h-dvh'}`}>
      <Routes location={location}>
        <Route path="/" element={<Navigate to={{ pathname: '/map', search: location.search }} replace />} />
        <Route path="/list" element={<ListView />} />
        <Route path="/map" element={<MapView />} />
        <Route path="/location/:storeId" element={<DetailView />} />
        <Route path="*" element={<Navigate to="/map" replace />} />
      </Routes>
      <Footer isMapView={isMapView} />
    </div>
  )
}

function App() {
  // If maintenance mode is enabled, show maintenance page
  if (MAINTENANCE_MODE) {
    return <MaintenancePage />
  }

  return (
    <Router basename="/">
      <AppContent />
    </Router>
  )
}

export default App
