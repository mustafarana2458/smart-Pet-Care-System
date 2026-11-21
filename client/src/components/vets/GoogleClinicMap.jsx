/**
 * Vet Locator "Google Map" mode: a Google map (Maps JavaScript API) showing
 *   - our own clinics with our paw pins, and
 *   - Google Places vet clinics with Google's red pins,
 * clustered together (supercluster, the same as our own map), plus the user's dot, the selected
 * clinic's info window and an optional driving route.
 *
 * The map's Google logo and credits stay visible (Google attribution rules). The parent
 * (VetLocator) loads the Google libraries and passes them in as `libs`; this component never
 * stores anything Google returns.
 */
import { useEffect, useRef, useState } from 'react'
import Supercluster from 'supercluster'
import { Search } from 'lucide-react'
import { PAKISTAN_VIEW, directionsUrl, telHref } from '../../utils/clinics'

// Lucide "paw-print" icon as a string: markers are plain DOM elements, not React
const PAW_SVG = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
  stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/>
  <path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>`

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))

function ourPinElement(clinic, selected) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = `clinic-pin${selected ? ' is-selected' : ''}`
  el.title = clinic.name
  el.setAttribute('aria-label', `Show ${clinic.name}`)
  el.innerHTML = `${selected ? '<span class="clinic-pin__glow"></span>' : ''}<span class="clinic-pin__head">${PAW_SVG(selected ? 18 : 15)}</span>`
  return el
}

function clusterElement(count) {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'clinic-cluster'
  el.style.setProperty('--size', `${34 + Math.min(count, 10) * 3}px`)
  el.setAttribute('aria-label', `${count} clinics here, zoom in`)
  el.textContent = String(count)
  return el
}

function userDotElement() {
  const el = document.createElement('span')
  el.className = 'user-dot'
  el.setAttribute('role', 'img')
  el.setAttribute('aria-label', 'You are here')
  el.innerHTML = '<span class="user-dot__pulse"></span>'
  return el
}

/** Info window for the selected clinic: name, distance, Call and Directions. */
function infoContent(c) {
  const el = document.createElement('div')
  el.className = 'gmap-info'
  const meta = [c.area || c.address, c.distanceKm != null ? `${c.distanceKm} km` : ''].filter(Boolean).join(' · ')
  el.innerHTML = `
    <p class="gmap-info__name">${escapeHtml(c.name)}</p>
    ${meta ? `<p class="gmap-info__meta">${escapeHtml(meta)}</p>` : ''}
    <p class="gmap-info__source">${c.google ? 'From Google Maps' : 'From our clinic list'}</p>
    <div class="gmap-info__actions">
      ${c.phones[0] ? `<a class="gmap-info__btn is-outline" href="${escapeHtml(telHref(c.phones[0]))}">Call</a>` : ''}
      <a class="gmap-info__btn" href="${escapeHtml(directionsUrl(c))}" target="_blank" rel="noopener noreferrer">Directions</a>
    </div>`
  return el
}

export default function GoogleClinicMap({ libs, mapId, dark, clinics, selectedId, onSelect, userPos, route, onSearchArea }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const userMarkerRef = useRef(null)
  const infoRef = useRef(null)
  const routeLineRef = useRef(null)
  const programmatic = useRef(false)
  const lastFitKey = useRef('')
  const [ready, setReady] = useState(false)
  const [moved, setMoved] = useState(false)
  const [viewTick, setViewTick] = useState(0) // bumps on every 'idle' so clusters follow the view

  const onSelectRef = useRef(onSelect)
  onSelectRef.current = onSelect

  // ── Create the map (again when light/dark changes: Google sets the colour scheme at creation) ──
  useEffect(() => {
    const { Map, InfoWindow } = libs.maps
    const scheme = libs.core.ColorScheme
    const map = new Map(containerRef.current, {
      mapId,
      center: { lat: PAKISTAN_VIEW.lat, lng: PAKISTAN_VIEW.lng },
      zoom: 5,
      minZoom: 4,
      colorScheme: dark ? (scheme?.DARK ?? 'DARK') : (scheme?.LIGHT ?? 'LIGHT'),
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      clickableIcons: false, // Google's own POI pop-ups would cover our clinic info
      gestureHandling: 'greedy',
    })
    mapRef.current = map
    infoRef.current = new InfoWindow({ headerDisabled: true, maxWidth: 260 })
    lastFitKey.current = ''

    const listeners = [
      map.addListener('idle', () => {
        programmatic.current = false
        setViewTick((t) => t + 1)
      }),
      map.addListener('dragstart', () => setMoved(true)),
      map.addListener('zoom_changed', () => { if (!programmatic.current) setMoved(true) }),
      map.addListener('click', () => infoRef.current?.close()),
    ]
    setReady(true)
    return () => {
      listeners.forEach((l) => l.remove())
      markersRef.current.forEach((m) => { m.map = null })
      markersRef.current = []
      userMarkerRef.current = null
      routeLineRef.current?.setMap(null)
      routeLineRef.current = null
      infoRef.current?.close()
      mapRef.current = null
      setReady(false)
    }
  }, [libs, mapId, dark])

  // ── Clusters + pins, redrawn when the view or the clinics change ──
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const { AdvancedMarkerElement, PinElement } = libs.marker
    const zoom = Math.round(map.getZoom() ?? 5)
    const index = new Supercluster({ radius: 48, maxZoom: 15 })
    index.load(clinics.filter((c) => c.id !== selectedId).map((c) => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: [c.lng, c.lat] }, properties: { clinic: c },
    })))

    markersRef.current.forEach((m) => { m.map = null })
    const next = []
    const add = (position, content, zIndex, onClick, title) => {
      const marker = new AdvancedMarkerElement({ map, position, content, zIndex, title, gmpClickable: true })
      marker.addEventListener('gmp-click', onClick)
      next.push(marker)
    }

    for (const f of index.getClusters([-180, -85, 180, 85], zoom)) {
      const [lng, lat] = f.geometry.coordinates
      if (f.properties.cluster) {
        const target = Math.min(index.getClusterExpansionZoom(f.properties.cluster_id), 17)
        add({ lat, lng }, clusterElement(f.properties.point_count), 3, () => { map.panTo({ lat, lng }); map.setZoom(target) })
        continue
      }
      const c = f.properties.clinic
      const content = c.google
        ? new PinElement({ background: '#EA4335', borderColor: '#B31412', glyphColor: '#FFFFFF' })
        : ourPinElement(c, false)
      add({ lat, lng }, content.element ?? content, 2, () => onSelectRef.current(c.id), c.name)
    }

    const selected = clinics.find((c) => c.id === selectedId)
    if (selected) {
      const content = selected.google
        ? new PinElement({ background: '#C5221F', borderColor: '#8C1111', glyphColor: '#FFFFFF', scale: 1.45 })
        : ourPinElement(selected, true)
      add({ lat: selected.lat, lng: selected.lng }, content.element ?? content, 4, () => {
        infoRef.current.setContent(infoContent(selected))
        infoRef.current.open({ map, anchor: next.at(-1) })
      }, selected.name)
    }
    markersRef.current = next
  }, [libs, ready, clinics, selectedId, viewTick])

  // ── Selected clinic: zoom there and open its info window ──
  useEffect(() => {
    const map = mapRef.current
    const selected = clinics.find((c) => c.id === selectedId)
    if (!map || !ready || !selected) { infoRef.current?.close(); return }
    programmatic.current = true
    map.panTo({ lat: selected.lat, lng: selected.lng })
    if ((map.getZoom() ?? 0) < 15) map.setZoom(15)
    const t = setTimeout(() => {
      const anchor = markersRef.current.at(-1)
      infoRef.current.setContent(infoContent(selected))
      infoRef.current.open({ map, anchor })
    }, 350)
    return () => clearTimeout(t)
  }, [selectedId, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Fit all results (and the user) when the result set changes ──
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const points = clinics.map((c) => ({ lat: c.lat, lng: c.lng }))
    if (userPos) points.push(userPos)
    if (points.length === 0) return
    const key = clinics.map((c) => c.id).join(',') + (userPos ? `|${userPos.lat},${userPos.lng}` : '')
    if (key === lastFitKey.current) return
    lastFitKey.current = key
    programmatic.current = true
    setMoved(false)
    if (points.length === 1) { map.setCenter(points[0]); map.setZoom(14); return }
    const bounds = new libs.core.LatLngBounds()
    points.forEach((p) => bounds.extend(p))
    map.fitBounds(bounds, { top: 60, bottom: 40, left: 30, right: 30 })
    libs.core.event.addListenerOnce(map, 'idle', () => { if (map.getZoom() > 15) map.setZoom(15) })
  }, [clinics, userPos, ready, libs])

  // ── "You are here" dot ──
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return undefined
    if (!userPos) return undefined
    const marker = new libs.marker.AdvancedMarkerElement({ map, position: userPos, content: userDotElement(), zIndex: 1, title: 'You are here' })
    userMarkerRef.current = marker
    return () => { marker.map = null }
  }, [userPos, ready, libs])

  // ── Driving route ──
  useEffect(() => {
    const map = mapRef.current
    routeLineRef.current?.setMap(null)
    routeLineRef.current = null
    if (!map || !ready || !route) return
    const path = route.coordinates.map(([lng, lat]) => ({ lat, lng }))
    routeLineRef.current = new libs.maps.Polyline({
      map, path, strokeColor: '#1A73E8', strokeOpacity: 0.9, strokeWeight: 5, zIndex: 0,
    })
    const bounds = new libs.core.LatLngBounds()
    path.forEach((p) => bounds.extend(p))
    programmatic.current = true
    map.fitBounds(bounds, 50)
  }, [route, ready, libs])

  const searchHere = () => {
    const map = mapRef.current
    const b = map?.getBounds()
    if (!b) return
    setMoved(false)
    const ne = b.getNorthEast()
    const sw = b.getSouthWest()
    onSearchArea({ south: sw.lat(), west: sw.lng(), north: ne.lat(), east: ne.lng() }, map.getZoom())
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      {/* Which pin is which */}
      <div className="absolute left-2 bottom-7 z-10 flex items-center gap-3 rounded-lg bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-[#1F1F1F] shadow-card">
        <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-full bg-dark" /> Our clinics</span>
        <span className="flex items-center gap-1"><span className="inline-block w-2.5 h-2.5 rounded-full bg-[#EA4335]" /> Google Maps</span>
      </div>

      {moved && onSearchArea && (
        <button type="button" onClick={searchHere}
          className="absolute left-1/2 -translate-x-1/2 top-3 z-10 flex items-center gap-1.5 rounded-full bg-white px-4 py-2
                     text-xs font-semibold text-[#1F1F1F] shadow-card border border-[#dadce0] hover:bg-[#f8f9fa]">
          <Search size={13} /> Search this area
        </button>
      )}
    </div>
  )
}
