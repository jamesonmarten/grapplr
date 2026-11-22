import { Capacitor } from '@capacitor/core'

const PROD = 'https://grapplr-bice.vercel.app'
// Native apps and local dev have no /api of their own, so they call the deployed functions.
const API_BASE = import.meta.env.VITE_API_BASE ?? (Capacitor.isNativePlatform() || import.meta.env.DEV ? PROD : '')

const cache = new Map()

export async function fetchLiveEvents({ lat, lng, radius = 150 } = {}) {
  const params = new URLSearchParams({ radius: String(radius) })
  if (lat != null && lng != null) {
    params.set('lat', lat.toFixed(2))
    params.set('lng', lng.toFixed(2))
  }
  const key = params.toString()
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(`${API_BASE}/api/events?${key}`)
        .then((r) => {
          if (!r.ok) throw new Error('Live events are unavailable right now.')
          return r.json()
        })
        .catch((err) => {
          cache.delete(key)
          throw err
        }),
    )
  }
  return cache.get(key)
}

export const formatPrice = (p) =>
  p ? `${p.currency === 'USD' || !p.currency ? '$' : `${p.currency} `}${Math.round(p.min)}${p.max && p.max !== p.min ? `–${Math.round(p.max)}` : ''}` : null

export function eventDate(e) {
  const d = new Date(e.start?.length === 10 ? `${e.start}T12:00:00` : e.start)
  return Number.isNaN(d.getTime()) ? null : d
}
