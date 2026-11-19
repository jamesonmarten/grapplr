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

const STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
  DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
  IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
  NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
  NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
  PR: 'Puerto Rico', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas',
  UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
}
const ABBR = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v.toLowerCase(), k]))

// "Longwood, FL" → [{ label, lat, lng }] via Open-Meteo (free, keyless).
export async function searchCities(text) {
  const [name, state = ''] = text.split(',').map((s) => s.trim())
  if (name.length < 2) return []
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en&countryCode=US`,
  )
  if (!res.ok) throw new Error('Location search is unavailable right now.')
  const { results = [] } = await res.json()
  const want = state.toLowerCase()
  return results
    .filter((r) => r.admin1)
    .map((r) => {
      const abbr = ABBR[r.admin1.toLowerCase()] ?? r.admin1
      return { label: `${r.name}, ${abbr}`, state: r.admin1, abbr, lat: +r.latitude.toFixed(2), lng: +r.longitude.toFixed(2) }
    })
    .filter((r) => !want || r.abbr.toLowerCase() === want || r.state.toLowerCase().startsWith(want))
    .filter((r, i, all) => all.findIndex((x) => x.label === r.label) === i)
    .slice(0, 6)
}

export async function reverseCity({ lat, lng }) {
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
  )
  if (!res.ok) return ''
  const d = await res.json()
  const city = d.locality || d.city
  const st = d.principalSubdivisionCode?.split('-')[1] ?? d.principalSubdivision
  return city ? [city, st].filter(Boolean).join(', ') : ''
}
