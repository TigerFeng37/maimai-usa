import { TileLayer } from 'react-leaflet'
import { CARTO_TILE_URL } from '../utils/cartoTiles'

/** The one basemap used by every map on the site. */
function MapTiles() {
  return (
    <TileLayer
      className="map-tiles"
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      url={CARTO_TILE_URL}
    />
  )
}

export default MapTiles
