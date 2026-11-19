export function distanceMiles(a, b) {
  if (a?.lat == null || b?.lat == null) return null
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 3958.8 * Math.asin(Math.sqrt(h))
}

export const formatMiles = (m) => (m == null ? null : m < 1 ? '<1 mi' : `${Math.round(m)} mi`)

// Rounded to ~1km so exact home locations are never stored.
export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not supported on this device'))
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(2), lng: +p.coords.longitude.toFixed(2) }),
      reject,
      { timeout: 10000 },
    )
  })
}
