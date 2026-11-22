// GET /api/events?lat=..&lng=..&radius=150
// Aggregates real upcoming grappling tournaments (Smoothcomp public calendar) and, when
// TICKETMASTER_API_KEY is set, pro MMA/boxing/wrestling events with live ticket prices.

const SMOOTHCOMP_URL = 'https://smoothcomp.com/en/events/upcoming'
const TM_URL = 'https://app.ticketmaster.com/discovery/v2/events.json'

function milesBetween(aLat, aLng, bLat, bLng) {
  const r = (d) => (d * Math.PI) / 180
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2
  return 2 * 3958.8 * Math.asin(Math.sqrt(h))
}

function extractArray(html, marker) {
  const start = html.indexOf(marker)
  if (start < 0) return []
  const s = html.slice(start + marker.length - 1)
  let depth = 0
  let inStr = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inStr) {
      if (c === '\\') i++
      else if (c === '"') inStr = false
    } else if (c === '"') inStr = true
    else if (c === '[') depth++
    else if (c === ']' && --depth === 0) return JSON.parse(s.slice(0, i + 1))
  }
  return []
}

async function smoothcomp() {
  const res = await fetch(SMOOTHCOMP_URL, {
    headers: { 'User-Agent': 'GrapplrEvents/1.0 (+https://grapplr.org)', Accept: 'text/html' },
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`smoothcomp ${res.status}`)
  return extractArray(await res.text(), 'var events = [')
    .filter((e) => !e.eventEnded && e.location_lat)
    .map((e) => ({
      id: `sc-${e.id}`,
      source: 'Smoothcomp',
      kind: 'Tournament',
      title: e.title,
      start: e.startdate,
      end: e.enddate,
      city: e.location_city,
      country: e.location_country,
      lat: +e.location_lat,
      lng: +e.location_long,
      url: e.url,
      image: e.cover_image?.startsWith('https://') ? e.cover_image : '',
      price: null,
      status: 'Registration open',
    }))
}

async function ticketmaster(lat, lng, radius) {
  const key = process.env.TICKETMASTER_API_KEY
  if (!key) return []
  const params = new URLSearchParams({
    apikey: key,
    classificationName: 'Mixed Martial Arts,Boxing,Wrestling',
    size: '100',
    sort: 'date,asc',
    countryCode: 'US',
  })
  if (lat && lng) {
    params.set('latlong', `${lat},${lng}`)
    params.set('radius', String(radius))
    params.set('unit', 'miles')
  }
  const res = await fetch(`${TM_URL}?${params}`, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`ticketmaster ${res.status}`)
  const json = await res.json()
  return (json._embedded?.events ?? []).map((e) => {
    const venue = e._embedded?.venues?.[0]
    const range = e.priceRanges?.[0]
    return {
      id: `tm-${e.id}`,
      source: 'Ticketmaster',
      kind: e.classifications?.[0]?.genre?.name ?? 'Fight night',
      title: e.name,
      start: e.dates?.start?.dateTime ?? e.dates?.start?.localDate,
      end: null,
      city: [venue?.city?.name, venue?.state?.stateCode].filter(Boolean).join(', '),
      venue: venue?.name ?? '',
      country: venue?.country?.countryCode ?? 'US',
      lat: venue?.location ? +venue.location.latitude : null,
      lng: venue?.location ? +venue.location.longitude : null,
      url: e.url,
      image: e.images?.find((i) => i.ratio === '16_9' && i.width >= 640)?.url ?? e.images?.[0]?.url ?? '',
      price: range ? { min: range.min, max: range.max, currency: range.currency } : null,
      status: { onsale: 'On sale', offsale: 'Off sale', cancelled: 'Cancelled', postponed: 'Postponed', rescheduled: 'Rescheduled' }[e.dates?.status?.code] ?? 'On sale',
    }
  })
}

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://x')
  const lat = parseFloat(url.searchParams.get('lat'))
  const lng = parseFloat(url.searchParams.get('lng'))
  const radius = Math.min(parseFloat(url.searchParams.get('radius')) || 150, 500)
  const hasPoint = Number.isFinite(lat) && Number.isFinite(lng)

  const [sc, tm] = await Promise.allSettled([smoothcomp(), ticketmaster(hasPoint && lat.toFixed(2), hasPoint && lng.toFixed(2), radius)])
  const sources = { smoothcomp: sc.status === 'fulfilled', ticketmaster: tm.status === 'fulfilled' && !!process.env.TICKETMASTER_API_KEY }

  const today = new Date().toISOString().slice(0, 10)
  const events = [...(sc.value ?? []), ...(tm.value ?? [])]
    .filter((e) => (e.end ?? e.start ?? '').slice(0, 10) >= today)
    .map((e) => ({ ...e, miles: hasPoint && e.lat != null ? Math.round(milesBetween(lat, lng, e.lat, e.lng)) : null }))
    .filter((e) => (hasPoint ? e.miles != null && e.miles <= radius : e.country === 'US'))
    .sort((a, b) => String(a.start).localeCompare(String(b.start)))
    .slice(0, 150)

  res.setHeader('Access-Control-Allow-Origin', '*')
  // Edge-cache so upstream calendars are hit at most a few times a day.
  res.setHeader('Cache-Control', 's-maxage=10800, stale-while-revalidate=86400')
  res.status(200).json({ updated: new Date().toISOString(), sources, events })
}
