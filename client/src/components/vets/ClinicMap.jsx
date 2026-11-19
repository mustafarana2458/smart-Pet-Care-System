/**
 * Vet Locator map: MapLibre GL (via react-map-gl) with OpenFreeMap vector tiles, no API key.
 *  - Warm brown/cream style with English labels and 3D buildings (see mapStyle.js)
 *  - 2D/3D toggle; tilt and rotate in 3D (right-drag / two fingers)
 *  - Custom HTML pins (they still show when tiles can't load), highlighted selected clinic,
 *    pulsing "you are here" dot, clustering of nearby clinics (supercluster)
 *  - Smooth fly-to when a clinic is selected (card click or pin click)
 *  - Offline / blocked tiles: a notice; the clinic list on the page keeps working
 * If WebGL is missing, VetLocator shows ClinicMapLite (Leaflet) instead.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Map, { Marker, Popup, NavigationControl, AttributionControl } from 'react-map-gl/maplibre'
import { setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
// MapLibre looks for its tile worker next to its own file, which Vite moves when bundling;
// hand it the worker's real URL instead (works in dev and in the production build).
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import Supercluster from 'supercluster'
import { WifiOff, PawPrint, Box, Map as MapIcon, Navigation, Phone } from 'lucide-react'
import { PAKISTAN_VIEW, directionsUrl, telHref } from '../../utils/clinics'
import { mapStyle, BUILDING_3D_LAYER } from './mapStyle'

setWorkerUrl(maplibreWorkerUrl)

const PITCH_3D = 55
const BEARING_3D = -17
const MIN_FPS_3D = 20

/** In 3D the tilt grows with zoom: flat for the whole country, tilted in a city. */
const pitchForZoom = (zoom) => (zoom < 8 ? 0 : zoom < 11 ? 30 : PITCH_3D) // below this while moving, 3D is switched off automatically

export default function ClinicMap({ clinics, selectedId, onSelect, userPos, lowPower = false, autoDowngrade = true }) {
  const mapRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [is3d, setIs3d] = useState(!lowPower)
  const [zoom, setZoom] = useState(11)
  const [popupOpen, setPopupOpen] = useState(false)
  const [tiles, setTiles] = useState({ loaded: false, failed: false, slow: false })
  const [downgraded, setDowngraded] = useState(false)
  const fpsChecked = useRef(false)
  const lastFitKey = useRef('')

  const selected = clinics.find((c) => c.id === selectedId) || null
  const duration = (ms) => (lowPower ? Math.round(ms * 0.5) : ms)

  // ── Clustering (the selected clinic is always drawn on its own) ──
  const index = useMemo(() => {
    const sc = new Supercluster({ radius: 48, maxZoom: 15 })
    sc.load(clinics.filter((c) => c.id !== selectedId).map((c) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [c.lng, c.lat] },
      properties: { clinic: c },
    })))
    return sc
  }, [clinics, selectedId])
  const clusters = useMemo(() => index.getClusters([-180, -85, 180, 85], zoom), [index, zoom])

  // ── Tile loading / offline detection ──
  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) setTiles((t) => ({ ...t, failed: true }))
    const timer = setTimeout(() => setTiles((t) => (t.loaded ? t : { ...t, slow: true })), 12000)
    return () => clearTimeout(timer)
  }, [])

  const handleLoad = useCallback((e) => {
    const map = e.target
    setLoaded(true)
    // Start the credits collapsed (the "i" button opens them) so they don't cover a small map
    map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
    map.on('sourcedata', (ev) => {
      if (ev.sourceId === 'openmaptiles' && ev.tile) setTiles((t) => (t.loaded ? t : { ...t, loaded: true }))
    })
  }, [])

  // ── Slow-device watchdog: measure the frame rate during the first 3D fly-to (the heaviest
  // moment: zooming into 3D buildings). Only when 3D was chosen automatically; a user who
  // presses "3D" keeps it.
  const checkFrameRate = useCallback(() => {
    if (!autoDowngrade || fpsChecked.current) return
    fpsChecked.current = true
    let frames = 0
    const start = performance.now()
    const tick = (now) => {
      frames += 1
      if (now - start < 2000) { requestAnimationFrame(tick); return }
      const fps = (frames * 1000) / (now - start)
      if (import.meta.env.DEV) console.info(`[map] 3D frame rate ${fps.toFixed(1)} fps`)
      if (fps < MIN_FPS_3D) { setIs3d(false); setDowngraded(true) }
    }
    requestAnimationFrame(tick)
  }, [autoDowngrade])

  const handleError = useCallback((e) => {
    // Tile / font / TileJSON fetch failures (offline, blocked network)
    if (e?.sourceId || /fetch|network|load|AJAXError/i.test(e?.error?.message || '')) {
      setTiles((t) => ({ ...t, failed: true }))
    } else {
      console.warn('[map]', e?.error || e)
    }
  }, [])

  const tilesUnavailable = !tiles.loaded && (tiles.failed || tiles.slow)

  // ── 2D / 3D ──
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!map || !loaded) return
    if (map.getLayer(BUILDING_3D_LAYER)) {
      map.setLayoutProperty(BUILDING_3D_LAYER, 'visibility', is3d ? 'visible' : 'none')
    }
    if (is3d) {
      map.dragRotate.enable(); map.touchPitch.enable(); map.touchZoomRotate.enableRotation()
      const zoom = map.getZoom()
      map.easeTo({ pitch: pitchForZoom(zoom), bearing: zoom < 8 ? 0 : map.getBearing() || BEARING_3D, duration: duration(1200) })
    } else {
      map.dragRotate.disable(); map.touchPitch.disable(); map.touchZoomRotate.disableRotation()
      map.easeTo({ pitch: 0, bearing: 0, duration: duration(900) })
    }
  }, [is3d, loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fly to the selected clinic ──
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!map || !loaded || !selected) return
    setPopupOpen(true)
    // Put the pin below the middle so its popup fits above it, even on the short phone map
    const height = map.getContainer().clientHeight
    map.flyTo({
      center: [selected.lng, selected.lat],
      offset: [0, Math.round(Math.min(120, height * 0.28))],
      zoom: Math.max(map.getZoom(), 15.5),
      pitch: is3d ? PITCH_3D : 0,
      bearing: is3d ? map.getBearing() || BEARING_3D : 0,
      speed: 1.1,
      curve: 1.5,
      duration: duration(2200),
      essential: true,
    })
    if (is3d) checkFrameRate()
  }, [selected?.id, loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fit all results (and the user) when the result set changes ──
  useEffect(() => {
    const map = mapRef.current?.getMap()
    if (!map || !loaded) return
    const points = clinics.map((c) => [c.lng, c.lat])
    if (userPos) points.push([userPos.lng, userPos.lat])
    if (points.length === 0) return // e.g. while the list reloads: keep the current view

    const key = clinics.map((c) => c.id).join(',') + (userPos ? `|${userPos.lat},${userPos.lng}` : '')
    if (key === lastFitKey.current) return
    const first = lastFitKey.current === ''
    lastFitKey.current = key
    const animate = { duration: first ? 0 : duration(1200), essential: true }
    const tilt = (zoom) => (is3d ? { pitch: pitchForZoom(zoom), bearing: zoom < 8 ? 0 : map.getBearing() } : {})
    if (points.length === 1) {
      map.easeTo({ center: points[0], zoom: 14, ...tilt(14), ...animate })
      return
    }
    const lngs = points.map((p) => p[0])
    const lats = points.map((p) => p[1])
    const camera = map.cameraForBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: { top: 70, bottom: 50, left: 40, right: 40 }, maxZoom: 14 },
    )
    if (camera) map.easeTo({ center: camera.center, zoom: camera.zoom, ...tilt(camera.zoom), ...animate })
  }, [clinics, userPos, loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  const zoomIntoCluster = (cluster) => {
    const map = mapRef.current?.getMap()
    if (!map) return
    const target = Math.min(index.getClusterExpansionZoom(cluster.properties.cluster_id), 17)
    map.easeTo({ center: cluster.geometry.coordinates, zoom: target, duration: duration(800) })
  }

  return (
    <div className="relative h-full w-full">
      <Map
        ref={mapRef}
        mapStyle={mapStyle}
        initialViewState={{
          longitude: PAKISTAN_VIEW.lng,
          latitude: PAKISTAN_VIEW.lat,
          zoom: PAKISTAN_VIEW.zoom,
          pitch: 0,
          bearing: 0,
        }}
        minZoom={3.5}
        maxZoom={18.5}
        maxPitch={70}
        fadeDuration={lowPower ? 0 : 300}
        attributionControl={false}
        onLoad={handleLoad}
        onError={handleError}
        onMove={(e) => {
          const z = Math.floor(e.viewState.zoom)
          if (z !== zoom) setZoom(z)
        }}
        style={{ width: '100%', height: '100%', background: '#F4ECD6' }}
      >
        <NavigationControl position="top-right" visualizePitch showCompass={is3d} />
        {/* Credits (OpenFreeMap, OpenMapTiles, OpenStreetMap) come from the tile source itself */}
        <AttributionControl position="bottom-right" compact />

        {clusters.map((f) => {
          const [lng, lat] = f.geometry.coordinates
          if (f.properties.cluster) {
            const n = f.properties.point_count
            return (
              <Marker key={`cluster-${f.properties.cluster_id}`} longitude={lng} latitude={lat} anchor="center">
                <button type="button" className="clinic-cluster" style={{ '--size': `${34 + Math.min(n, 10) * 3}px` }}
                  onClick={(e) => { e.stopPropagation(); zoomIntoCluster(f) }}
                  aria-label={`${n} clinics here, zoom in`}>
                  {n}
                </button>
              </Marker>
            )
          }
          const c = f.properties.clinic
          return (
            <Marker key={c.id} longitude={lng} latitude={lat} anchor="bottom">
              <button type="button" className="clinic-pin" title={c.name} aria-label={`Show ${c.name}`}
                onClick={(e) => { e.stopPropagation(); onSelect(c.id) }}>
                <span className="clinic-pin__head"><PawPrint size={15} strokeWidth={2.4} /></span>
              </button>
            </Marker>
          )
        })}

        {selected && (
          <Marker longitude={selected.lng} latitude={selected.lat} anchor="bottom" style={{ zIndex: 5 }}>
            <button type="button" className="clinic-pin is-selected" aria-label={`${selected.name} (selected)`}
              onClick={(e) => { e.stopPropagation(); setPopupOpen(true) }}>
              <span className="clinic-pin__glow" />
              <span className="clinic-pin__head"><PawPrint size={18} strokeWidth={2.4} /></span>
            </button>
          </Marker>
        )}

        {selected && popupOpen && (
          <Popup longitude={selected.lng} latitude={selected.lat} anchor="bottom" offset={[0, -50]}
            closeOnClick={false} focusAfterOpen={false} onClose={() => setPopupOpen(false)}
            className="clinic-popup" maxWidth="240px">
            <p className="font-semibold text-sm text-text-main leading-snug pr-4 line-clamp-2" title={selected.name}>{selected.name}</p>
            <p className="text-xs text-text-muted mt-0.5">
              {selected.area}{selected.distanceKm != null && ` · ${selected.distanceKm} km`}
              {selected.open24h && <span className="ml-1.5 font-semibold text-red-700">24/7</span>}
            </p>
            {selected.locationPrecision === 'approximate' && (
              <p className="text-[11px] italic text-text-muted mt-0.5">Approximate location</p>
            )}
            <div className="flex gap-1.5 mt-2">
              {selected.phones[0] && (
                <a href={telHref(selected.phones[0])} className="clinic-popup__btn border border-dark text-dark">
                  <Phone size={12} /> Call
                </a>
              )}
              <a href={directionsUrl(selected)} target="_blank" rel="noopener noreferrer"
                className="clinic-popup__btn bg-dark text-cream">
                <Navigation size={12} /> Directions
              </a>
            </div>
          </Popup>
        )}

        {userPos && (
          <Marker longitude={userPos.lng} latitude={userPos.lat} anchor="center" style={{ zIndex: 4 }}>
            <span className="user-dot" role="img" aria-label="You are here" title="You are here">
              <span className="user-dot__pulse" />
            </span>
          </Marker>
        )}
      </Map>

      {/* 2D / 3D toggle */}
      <button type="button" onClick={() => { fpsChecked.current = true; setIs3d((v) => !v); setDowngraded(false) }} aria-pressed={is3d}
        title={is3d ? 'Switch to flat 2D map' : 'Switch to 3D map with buildings'}
        className="absolute left-3 bottom-3 z-10 flex items-center gap-1.5 rounded-lg bg-parchment/95 border border-border
                   px-3 py-2 text-xs font-bold text-dark shadow-card hover:bg-cream-light transition-colors backdrop-blur">
        {is3d ? <MapIcon size={14} /> : <Box size={14} />}
        {is3d ? '2D' : '3D'}
      </button>

      {downgraded && !tilesUnavailable && (
        <div role="status" className="absolute left-3 right-14 top-3 z-10 rounded-lg bg-parchment/95 border border-border
                        px-3 py-2 text-xs text-text-soft shadow-card">
          Switched to the flat 2D map for smoother performance on this device. Tap <strong>3D</strong> to try again.
        </div>
      )}

      {tilesUnavailable && (
        <div role="status" className="absolute left-3 right-14 top-3 z-10 flex items-start gap-2 rounded-lg bg-white/95 border border-border
                        px-3 py-2 text-xs text-text-soft shadow-card">
          <WifiOff size={14} className="shrink-0 mt-0.5 text-red-500" />
          <span>
            {tiles.failed
              ? "Map tiles couldn't load (are you offline?). The clinic list still works."
              : 'The map is taking a long time to load. The clinic list still works.'}
          </span>
        </div>
      )}
    </div>
  )
}
