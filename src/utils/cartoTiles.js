const CARTO_STYLE_URL = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'

const cartoApiKey = import.meta.env.VITE_CARTO_API_KEY

export const CARTO_TILE_URL = cartoApiKey
  ? `${CARTO_STYLE_URL}?key=${encodeURIComponent(cartoApiKey)}`
  : CARTO_STYLE_URL
