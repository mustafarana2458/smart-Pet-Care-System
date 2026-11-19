/**
 * MapLibre style for the Vet Locator, in the app's warm brown / cream palette.
 * Data: OpenFreeMap vector tiles (OpenMapTiles schema), free and without an API key, loaded
 * THROUGH OUR SERVER (/api/map/...), which keeps a copy on disk: OpenFreeMap is slow from
 * Pakistani connections, so each tile is downloaded once and then served locally.
 * Label fonts ship with the server (server/assets/map-fonts): labels never wait for the internet.
 *
 * Labels are English only: name:en -> name_en -> name:latin (romanised). There is deliberately
 * no fallback to `name` (often Urdu script), which would also download extra font files.
 *
 * Two building layers: a flat footprint (always on) and a 3D extrusion ("building-3d")
 * whose visibility is switched by the 2D/3D toggle in ClinicMap.
 */

// MapLibre needs absolute URLs; the API may be same-origin ("/api") or on another domain
const API_BASE = new URL(`${(import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')}/`, window.location.href).href
export const TILES_URL = `${API_BASE}map/tiles/{z}/{x}/{y}.pbf`
const GLYPHS_URL = `${API_BASE}map/fonts/{fontstack}/{range}.pbf`
const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> ' +
  'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'

export const BUILDING_3D_LAYER = 'building-3d'

const C = {
  land: '#F4ECD6',
  residential: '#EFE5C8',
  green: '#D9D7AE',
  greenDark: '#C9C796',
  water: '#BFD0D2',
  waterLine: '#A9C0C4',
  building: '#E4D5B0',
  buildingLine: '#D6C49A',
  extrusion: '#DCC69C',
  roadMinor: '#FFFDF7',
  roadMajor: '#FBF2DA',
  roadCasing: '#D9C99A',
  motorway: '#F1D7A2',
  motorwayCasing: '#C79A63',
  rail: '#C8B791',
  boundary: '#B59A72',
  label: '#622B14',
  labelSoft: '#6B4C30',
  labelMuted: '#8C7358',
  waterLabel: '#5E7E86',
  halo: '#FEFCF5',
}

const NAME = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], '']

const REGULAR = ['Noto Sans Regular']
const BOLD = ['Noto Sans Bold']

const isLine = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false]
const isPolygon = ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false]
const classIs = (...classes) => ['match', ['get', 'class'], classes, true, false]

/** Road width that grows with zoom (base width at z12 -> at z18). */
const width = (z12, z18) => ['interpolate', ['exponential', 1.5], ['zoom'], 10, z12 * 0.4, 12, z12, 18, z18]

const label = (size) => ({
  'text-field': NAME,
  'text-font': REGULAR,
  'text-size': size,
  'text-max-width': 8,
})

export const mapStyle = {
  version: 8,
  name: 'Smart Pet Care warm',
  glyphs: GLYPHS_URL,
  // Soft cream sky and haze on the horizon when the map is tilted in 3D
  sky: {
    'sky-color': '#F7F0DC',
    'horizon-color': '#EADFC0',
    'fog-color': '#F4ECD6',
    'sky-horizon-blend': 0.6,
    'horizon-fog-blend': 0.7,
    'fog-ground-blend': 0.35,
    'atmosphere-blend': 0,
  },
  sources: {
    // Tiles are listed directly (no TileJSON round trip). OpenMapTiles data stops at zoom 14;
    // MapLibre over-zooms those tiles for closer views.
    openmaptiles: { type: 'vector', tiles: [TILES_URL], minzoom: 0, maxzoom: 14, attribution: ATTRIBUTION },
  },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': C.land } },

    // ── Land use and water ──
    {
      id: 'landuse-residential', type: 'fill', source: 'openmaptiles', 'source-layer': 'landuse',
      filter: ['all', isPolygon, classIs('residential', 'suburb', 'neighbourhood')],
      paint: { 'fill-color': C.residential, 'fill-opacity': 0.7 },
    },
    {
      id: 'landcover-green', type: 'fill', source: 'openmaptiles', 'source-layer': 'landcover',
      filter: ['all', isPolygon, classIs('wood', 'grass', 'farmland')],
      paint: { 'fill-color': C.green, 'fill-opacity': 0.45 },
    },
    {
      id: 'park', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', filter: isPolygon,
      paint: { 'fill-color': C.green, 'fill-opacity': 0.75, 'fill-outline-color': C.greenDark },
    },
    {
      id: 'waterway', type: 'line', source: 'openmaptiles', 'source-layer': 'waterway', filter: isLine,
      paint: { 'line-color': C.waterLine, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 16, 3] },
    },
    {
      id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water',
      filter: ['all', isPolygon, ['!=', ['get', 'brunnel'], 'tunnel']],
      paint: { 'fill-color': C.water },
    },
    {
      id: 'aeroway', type: 'fill', source: 'openmaptiles', 'source-layer': 'aeroway', minzoom: 11,
      filter: ['all', isPolygon, classIs('runway', 'taxiway')],
      paint: { 'fill-color': '#E8DCC0' },
    },

    // ── Buildings: flat footprints, then the 3D extrusion ──
    {
      id: 'building', type: 'fill', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
      paint: {
        'fill-color': C.building,
        'fill-outline-color': C.buildingLine,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1],
      },
    },

    // ── Roads ──
    {
      id: 'road-path', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 14,
      filter: ['all', isLine, classIs('path')],
      paint: { 'line-color': '#E3D3AE', 'line-width': 1, 'line-dasharray': [2, 2] },
    },
    {
      id: 'road-minor', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 12,
      filter: ['all', isLine, classIs('minor', 'service', 'track')],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.roadMinor, 'line-width': width(1, 10) },
    },
    {
      id: 'road-major-casing', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 8,
      filter: ['all', isLine, classIs('primary', 'secondary', 'tertiary', 'trunk')],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.roadCasing, 'line-width': width(2.6, 20) },
    },
    {
      id: 'road-major', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 8,
      filter: ['all', isLine, classIs('primary', 'secondary', 'tertiary', 'trunk')],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.roadMajor, 'line-width': width(1.6, 17) },
    },
    {
      id: 'road-motorway-casing', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 5,
      filter: ['all', isLine, classIs('motorway')],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.motorwayCasing, 'line-width': width(3.2, 24) },
    },
    {
      id: 'road-motorway', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 5,
      filter: ['all', isLine, classIs('motorway')],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.motorway, 'line-width': width(2, 20) },
    },
    {
      id: 'railway', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 11,
      filter: ['all', isLine, classIs('rail', 'transit')],
      paint: { 'line-color': C.rail, 'line-width': 1.2, 'line-dasharray': [3, 2] },
    },
    {
      id: 'boundary', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary',
      filter: ['all', ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      paint: { 'line-color': C.boundary, 'line-width': 1, 'line-dasharray': [4, 2], 'line-opacity': 0.6 },
    },

    // ── 3D buildings (drawn after roads so they stand on top) ──
    {
      id: BUILDING_3D_LAYER, type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
      paint: {
        'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6],
          0, '#E6D6AE', 20, C.extrusion, 60, '#C9A97A'],
        // Buildings "grow" out of the ground between zoom 14 and 15.5
        'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'],
          14, 0, 15.5, ['coalesce', ['get', 'render_height'], 6]],
        'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'],
          14, 0, 15.5, ['coalesce', ['get', 'render_min_height'], 0]],
        'fill-extrusion-opacity': 0.88,
        'fill-extrusion-vertical-gradient': true,
      },
    },

    // ── Labels ──
    {
      id: 'water-label', type: 'symbol', source: 'openmaptiles', 'source-layer': 'water_name',
      layout: { ...label(12), 'text-letter-spacing': 0.05 },
      paint: { 'text-color': C.waterLabel, 'text-halo-color': C.halo, 'text-halo-width': 1.2 },
    },
    {
      id: 'road-label-minor', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name', minzoom: 15,
      filter: classIs('minor', 'service', 'track'),
      layout: { ...label(10.5), 'symbol-placement': 'line', 'text-rotation-alignment': 'map' },
      paint: { 'text-color': C.labelMuted, 'text-halo-color': C.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'road-label-major', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name', minzoom: 12,
      filter: classIs('primary', 'secondary', 'tertiary', 'trunk', 'motorway'),
      layout: { ...label(['interpolate', ['linear'], ['zoom'], 12, 10, 17, 13]), 'symbol-placement': 'line', 'text-rotation-alignment': 'map' },
      paint: { 'text-color': C.labelSoft, 'text-halo-color': C.halo, 'text-halo-width': 1.6 },
    },
    {
      id: 'poi-label', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi', minzoom: 15,
      filter: ['all', ['has', 'name'], ['<=', ['get', 'rank'], 20]],
      layout: { ...label(10.5), 'text-max-width': 7 },
      paint: { 'text-color': C.labelMuted, 'text-halo-color': C.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'place-neighbourhood', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place', minzoom: 11,
      filter: classIs('suburb', 'neighbourhood', 'quarter', 'hamlet', 'village'),
      layout: {
        ...label(['interpolate', ['linear'], ['zoom'], 11, 10.5, 15, 13]),
        'text-transform': 'uppercase', 'text-letter-spacing': 0.08,
      },
      paint: { 'text-color': C.labelSoft, 'text-halo-color': C.halo, 'text-halo-width': 1.6 },
    },
    {
      id: 'place-state', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place', maxzoom: 7,
      filter: classIs('state', 'province'),
      layout: { ...label(['interpolate', ['linear'], ['zoom'], 4, 11, 7, 14]), 'text-transform': 'uppercase', 'text-letter-spacing': 0.15 },
      paint: { 'text-color': C.labelMuted, 'text-halo-color': C.halo, 'text-halo-width': 1.6 },
    },
    {
      id: 'place-town', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place',
      filter: classIs('town'),
      layout: { ...label(['interpolate', ['linear'], ['zoom'], 8, 11, 14, 15]), 'text-font': BOLD },
      paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 1.8 },
    },
    {
      id: 'place-city', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place', maxzoom: 14,
      filter: classIs('city'),
      layout: { ...label(['interpolate', ['linear'], ['zoom'], 6, 13, 12, 20]), 'text-font': BOLD },
      paint: { 'text-color': C.label, 'text-halo-color': C.halo, 'text-halo-width': 2 },
    },
  ],
}
