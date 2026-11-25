/**
 * FALLBACK map (Leaflet, raster tiles). Used only when the browser has no WebGL, or when the
 * MapLibre map (ClinicMap.jsx) fails to start; it is loaded on demand, so normal users never
 * download it. Force it for testing with /vets?map=lite.
 *
 * Default tiles: Esri World Street Map (English labels, no API key,
 * free for non-commercial use with attribution). Standard OpenStreetMap tiles show Urdu labels
 * in Pakistan; they can be used instead via .env (see frontend/.env.example).
 * - Markers are drawn with CSS (L.divIcon), so they show even when tile images can't load.
 * - If tiles fail (offline), a notice is shown; the clinic list on the page keeps working.
 * Tile server is configurable: VITE_MAP_TILE_URL / VITE_MAP_ATTRIBUTION.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { WifiOff } from 'lucide-react'
import { PAKISTAN_VIEW } from '../../utils/clinics'

const TILE_URL = import.meta.env.VITE_MAP_TILE_URL ||
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'
const ATTRIBUTION = import.meta.env.VITE_MAP_ATTRIBUTION ||
  'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> &mdash; Sources: Esri, HERE, Garmin, USGS, ' +
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors and the GIS User Community'
const MAX_ZOOM = Number(import.meta.env.VITE_MAP_MAX_ZOOM) || 19

function pinIcon(selected) {
  return L.divIcon({
    className: '', // no default Leaflet icon styles
    html: `<span class="vet-pin${selected ? ' vet-pin--selected' : ''}"><span>🏥</span></span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -30],
  })
}

/** Moves the map when the selection or the result set changes. */
function MapController({ clinics, selected, userPos, route }) {
  const map = useMap()
  const lastFitKey = useRef('')

  useEffect(() => {
    if (selected) {
      map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 14), { duration: 0.6 })
    }
  }, [selected, map])

  useEffect(() => {
    // Fit all results (and the user) when the list changes, but not on every re-render
    const key = clinics.map((c) => c.id).join(',') + (userPos ? `|${userPos.lat},${userPos.lng}` : '')
    if (key === lastFitKey.current) return
    lastFitKey.current = key
    const points = clinics.map((c) => [c.lat, c.lng])
    if (userPos) points.push([userPos.lat, userPos.lng])
    if (points.length === 1) map.setView(points[0], 14)
    else if (points.length > 1) map.fitBounds(points, { padding: [30, 30], maxZoom: 14 })
  }, [clinics, userPos, map])

  useEffect(() => {
    if (route?.coordinates?.length) map.fitBounds(route.coordinates.map(([lng, lat]) => [lat, lng]), { padding: [30, 30], maxZoom: 15 })
  }, [route, map])

  return null
}

export default function ClinicMapLite({ clinics, selectedId, onSelect, userPos, route = null }) {
  const [tileStats, setTileStats] = useState({ loaded: 0, failed: 0 })
  const selected = clinics.find((c) => c.id === selectedId) || null
  const tilesUnavailable = tileStats.failed > 0 && tileStats.loaded === 0

  const tileHandlers = useMemo(() => ({
    tileload: () => setTileStats((s) => (s.loaded ? s : { ...s, loaded: 1 })),
    tileerror: () => setTileStats((s) => ({ ...s, failed: s.failed + 1 })),
  }), [])

  return (
    <div className="relative h-full w-full">
      <MapContainer center={[PAKISTAN_VIEW.lat, PAKISTAN_VIEW.lng]} zoom={5} maxZoom={MAX_ZOOM} scrollWheelZoom
        className="h-full w-full rounded-xl" style={{ background: '#E9E3CF' }}>
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={MAX_ZOOM} eventHandlers={tileHandlers} />
        {clinics.map((c) => (
          <Marker key={c.id} position={[c.lat, c.lng]} icon={pinIcon(c.id === selectedId)}
            eventHandlers={{ click: () => onSelect(c.id) }}>
            <Popup>
              <strong>{c.name}</strong><br />
              {c.area}{c.distanceKm != null && ` · ${c.distanceKm} km`}
              {c.locationPrecision === 'approximate' && <><br /><em>Approximate location</em></>}
            </Popup>
          </Marker>
        ))}
        {userPos && (
          <CircleMarker center={[userPos.lat, userPos.lng]} radius={8}
            pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }}>
            <Popup>You are here</Popup>
          </CircleMarker>
        )}
        {route && (
          <Polyline positions={route.coordinates.map(([lng, lat]) => [lat, lng])}
            pathOptions={{ color: '#1A73E8', weight: 5, opacity: 0.9 }} />
        )}
        <MapController clinics={clinics} selected={selected} userPos={userPos} route={route} />
      </MapContainer>

      {tilesUnavailable && (
        <div className="absolute inset-x-3 top-3 z-[1000] flex items-start gap-2 rounded-lg bg-white/95 border border-border
                        px-3 py-2 text-xs text-text-soft shadow-card">
          <WifiOff size={14} className="shrink-0 mt-0.5 text-red-500" />
          <span>Map tiles couldn't load (are you offline?). The clinic list still works.</span>
        </div>
      )}
    </div>
  )
}
