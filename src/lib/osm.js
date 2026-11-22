// Shared OpenStreetMap (ODbL) helpers for the build-time directory script and live map searches.
export const RELEVANT = /jiu|jitsu|bjj|grappl|mma|mixed.?martial|muay|boxing|kickbox|judo|wrestl|combat|fight|gracie|10th planet|submission|sambo|catch/i

const DISCIPLINE_PATTERNS = [
  ['BJJ', /jiu|jitsu|bjj|gracie|10th planet|grappl|submission/i],
  ['MMA', /mma|mixed.?martial|fight|combat/i],
  ['Muay Thai', /muay|thai/i],
  ['Boxing', /boxing/i],
  ['Kickboxing', /kickbox/i],
  ['Judo', /judo/i],
  ['Wrestling', /wrestl|catch/i],
]

export function overpassQuery([south, west, north, east], { full = true, timeout = 120 } = {}) {
  const bbox = [south, west, north, east].map((v) => v.toFixed(4)).join(',')
  return `[out:json][timeout:${timeout}][bbox:${bbox}];(
    nwr["sport"~"jiu|judo|wrestl|mixed_martial|mma|muay|boxing|kickbox|martial_arts|grappl|sambo",i];
    nwr["amenity"="dojo"];
    ${full ? 'nwr["leisure"="fitness_centre"]["name"~"jiu|jitsu|bjj|grappl|mma|muay|boxing|kickbox|judo|wrestl|gracie",i];' : ''}
  );out center tags;`
}

const clean = (s) => s?.trim().replace(/\s+/g, ' ')
const link = (u) => {
  const v = u?.trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  return /^[\w.-]+\.[a-z]{2,}/i.test(v) ? `https://${v}` : ''
}

export function toGym(el, metro = '', fallbackState = '') {
  const t = el.tags ?? {}
  const name = clean(t.name)
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  if (!name || lat == null) return null
  const text = `${name} ${t.sport ?? ''}`
  if (!RELEVANT.test(text)) return null
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
  const city = clean(t['addr:city']) || metro.split(',')[0] || ''
  const state = clean(t['addr:state']) || fallbackState
  const disciplines = DISCIPLINE_PATTERNS.filter(([, re]) => re.test(text)).map(([d]) => d)
  return {
    id: `osm-${el.type[0]}${el.id}`,
    name,
    city: [city, state].filter(Boolean).join(', '),
    metro,
    address: [street, t['addr:unit'] && `#${t['addr:unit']}`].filter(Boolean).join(' '),
    zip: t['addr:postcode'] ?? '',
    phone: clean(t.phone?.split(';')[0] ?? t['contact:phone']?.split(';')[0]) ?? '',
    email: clean(t.email ?? t['contact:email']) ?? '',
    website: link(t.website ?? t['contact:website'] ?? t.url),
    instagram: link(t['contact:instagram']),
    facebook: link(t['contact:facebook'] ?? t.facebook),
    hours: clean(t.opening_hours) ?? '',
    lat: +lat.toFixed(4),
    lng: +lng.toFixed(4),
    disciplines: disciplines.length ? disciplines : ['BJJ'],
    source: 'osm',
  }
}

const liveCache = new Map()
const LIVE_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

// Live lookup for whatever area is on screen, so the map works beyond the prebuilt metros.
export async function searchArea(bounds) {
  const key = bounds.map((v) => v.toFixed(2)).join(',')
  if (liveCache.has(key)) return liveCache.get(key)
  let lastError = 'OpenStreetMap’s free servers are busy right now — try again shortly.'
  for (const url of LIVE_ENDPOINTS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        // Overpass rejects requests that don't ask for JSON with a 406.
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({ data: overpassQuery(bounds, { full: false, timeout: 20 }) }),
        signal: AbortSignal.timeout(25000),
      })
      if (!res.ok) continue
      const json = await res.json()
      const gyms = json.elements.map((el) => toGym(el)).filter(Boolean)
      liveCache.set(key, gyms)
      return gyms
    } catch (err) {
      if (err.name === 'TimeoutError' || err.name === 'AbortError') lastError = 'That scan took too long — zoom in and try again.'
    }
  }
  throw new Error(lastError)
}
