import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
const STADIA_KEY = import.meta.env.VITE_STADIA_API_KEY
const STADIA_TILES = {
  url: `https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png?api_key=${STADIA_KEY}`,
  options: {
    maxZoom: 20,
    attribution: `&copy; <a href="https://stadiamaps.com/">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> ${OSM_ATTRIBUTION}`,
  },
}
const OSM_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  options: { maxZoom: 19, className: 'gr-tiles', attribution: OSM_ATTRIBUTION },
}

const icon = (cls, label = '') =>
  L.divIcon({ className: '', html: `<div class="gr-pin ${cls}">${label}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] })

const ICONS = {
  gym: icon('gr-pin-gym', 'G'),
  claimed: icon('gr-pin-claimed', 'G'),
  spot: icon('gr-pin-spot', '★'),
  pending: icon('gr-pin-pending', '?'),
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
  const meMarker = useRef(null)
  const handlers = useRef({})
  handlers.current = { onSelect, onPlace, onMove, placing }

  useEffect(() => {
    const m = L.map(el.current, { zoomControl: false, worldCopyJump: true }).setView(center, zoom)
    const fallback = () => L.tileLayer(OSM_TILES.url, OSM_TILES.options).addTo(m)
    if (STADIA_KEY) {
      let errors = 0
      const stadia = L.tileLayer(STADIA_TILES.url, STADIA_TILES.options).addTo(m)
      // Bad key or exhausted quota: swap to free OSM tiles instead of showing a blank map.
      stadia.on('tileerror', () => {
        if (++errors === 4) {
          m.removeLayer(stadia)
          fallback()
        }
      })
    } else fallback()
    L.control.zoom({ position: 'bottomright' }).addTo(m)
    layer.current = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 50, iconCreateFunction: clusterIcon }).addTo(m)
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
    group.clearLayers()
    group.addLayers(
      places.map((p) =>
        L.marker([p.lat, p.lng], { icon: ICONS[p.pin] ?? ICONS.gym, title: p.name }).on('click', () => handlers.current.onSelect?.(p)),
      ),
    )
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
