import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet.markercluster'
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet'
import { setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'maplibre-gl/dist/maplibre-gl.css'

setWorkerUrl(workerUrl)

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
// OpenFreeMap: free, keyless, no usage limits, commercial use allowed.
const VECTOR_STYLE = 'https://tiles.openfreemap.org/styles/dark'
const VECTOR_ATTRIBUTION = `<a href="https://openfreemap.org">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/">OpenMapTiles</a> ${OSM_ATTRIBUTION}`
const OSM_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  options: { maxZoom: 19, className: 'gr-tiles', attribution: OSM_ATTRIBUTION },
}

const hasWebGL = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

const icon = (cls, label = '') =>
  L.divIcon({ className: '', html: `<div class="gr-pin ${cls}">${label}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] })

const ICONS = {
  gym: icon('gr-pin-gym', 'G'),
  claimed: icon('gr-pin-claimed', 'G'),
  featured: icon('gr-pin-featured', '★'),
  spot: icon('gr-pin-spot', '★'),
  pending: icon('gr-pin-pending', '?'),
  event: icon('gr-pin-event', '◆'),
}

const clusterIcon = (cluster) => {
  const n = cluster.getChildCount()
  const size = n < 10 ? 34 : n < 50 ? 42 : 52
  return L.divIcon({ className: '', html: `<div class="gr-cluster" style="width:${size}px;height:${size}px">${n}</div>`, iconSize: [size, size] })
}

export default function MapView({ places, me, center, zoom = 11, placing, onSelect, onPlace, onMove, mapRef }) {
  const el = useRef(null)
  const map = useRef(null)
  const layer = useRef(null)
  const topLayer = useRef(null)
  const meMarker = useRef(null)
  const handlers = useRef({})
  handlers.current = { onSelect, onPlace, onMove, placing }

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, worldCopyJump: true, maxZoom: 19 }).setView(center, zoom)
    const fallback = () => L.tileLayer(OSM_TILES.url, OSM_TILES.options).addTo(m)
    if (hasWebGL()) {
      const vector = maplibreGL({ style: VECTOR_STYLE, attribution: VECTOR_ATTRIBUTION }).addTo(m)
      const gl = vector.getMaplibreMap()
      let loaded = false
      gl.once('load', () => (loaded = true))
      // Style server unreachable before first render: keep the map usable with raster tiles.
      gl.on('error', () => {
        if (loaded || !m.hasLayer(vector)) return
        m.removeLayer(vector)
        fallback()
      })
    } else fallback()
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    layer.current = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 50, chunkedLoading: true, iconCreateFunction: clusterIcon }).addTo(m)
    // Featured gyms never hide inside a cluster: their pins sit on their own layer, above the rest.
    topLayer.current = L.layerGroup().addTo(m)
    m.on('click', (e) => handlers.current.placing && handlers.current.onPlace?.({ lat: e.latlng.lat, lng: e.latlng.lng }))
    m.on('moveend', () => {
      const b = m.getBounds()
      handlers.current.onMove?.({ bounds: [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()], zoom: m.getZoom(), center: m.getCenter() })
    })
    map.current = m
    if (mapRef) mapRef.current = m
    m.fire('moveend')
    return () => m.remove()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const group = layer.current
    const top = topLayer.current
    group.clearLayers()
    top.clearLayers()
    const marker = (p) => L.marker([p.lat, p.lng], { icon: ICONS[p.pin] ?? ICONS.gym, title: p.name, ...(p.pin === 'featured' && { zIndexOffset: 500 }) }).on('click', () => handlers.current.onSelect?.(p))
    group.addLayers(places.filter((p) => p.pin !== 'featured').map(marker))
    places.filter((p) => p.pin === 'featured').forEach((p) => marker(p).addTo(top))
  }, [places])

  useEffect(() => {
    if (!me?.lat) return
    meMarker.current?.remove()
    meMarker.current = L.marker([me.lat, me.lng], { icon: icon('gr-pin-me'), interactive: false, zIndexOffset: 1000 }).addTo(map.current)
  }, [me?.lat, me?.lng])

  useEffect(() => {
    el.current.style.cursor = placing ? 'crosshair' : ''
  }, [placing])

  return <div ref={el} className="h-full w-full" />
}
