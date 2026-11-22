// Builds src/data/gyms.json from OpenStreetMap (ODbL, © OpenStreetMap contributors) via the Overpass API.
// Usage: node scripts/fetch-gyms.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { METROS } from '../src/lib/metros.js'

const RELEVANT = /jiu|jitsu|bjj|grappl|mma|mixed.?martial|muay|boxing|kickbox|judo|wrestl|combat|fight|gracie|10th planet|submission|sambo|catch/i
const DISCIPLINES = [
  ['BJJ', /jiu|jitsu|bjj|gracie|10th planet|grappl|submission/i],
  ['MMA', /mma|mixed.?martial|fight|combat/i],
  ['Muay Thai', /muay|thai/i],
  ['Boxing', /boxing/i],
  ['Kickboxing', /kickbox/i],
  ['Judo', /judo/i],
  ['Wrestling', /wrestl|catch/i],
]
const URL_OK = /^https?:\/\//i

// Bounding boxes are index-backed and far faster on Overpass than around: radius filters.
function query(lat, lng, full, km = 32) {
  const dLat = km / 111
  const dLng = km / (111 * Math.cos((lat * Math.PI) / 180))
  const bbox = [lat - dLat, lng - dLng, lat + dLat, lng + dLng].map((v) => v.toFixed(4)).join(',')
  return `[out:json][timeout:120][bbox:${bbox}];(
    nwr["sport"~"jiu|judo|wrestl|mixed_martial|mma|muay|boxing|kickbox|martial_arts|grappl|sambo",i];
    nwr["amenity"="dojo"];
    ${full ? 'nwr["leisure"="fitness_centre"]["name"~"jiu|jitsu|bjj|grappl|mma|muay|boxing|kickbox|judo|wrestl|gracie",i];' : ''}
  );out center tags;`
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]
const CACHE = '/tmp/grapplr-osm'
mkdirSync(CACHE, { recursive: true })

async function fetchMetro([metro, st, lat, lng], lane) {
  const file = `${CACHE}/${metro.replace(/\W+/g, '_')}.json`
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  for (let attempt = 0; attempt < 6; attempt++) {
    const url = ENDPOINTS[(lane + attempt) % ENDPOINTS.length]
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'User-Agent': 'GrapplrDirectoryBuilder/1.0 (+https://grapplr.org)', Accept: 'application/json' },
      body: new URLSearchParams({ data: query(lat, lng, attempt < 3) }),
      signal: AbortSignal.timeout(200000),
    }).catch(() => null)
    if (res?.ok) {
      const json = await res.json().catch(() => ({ remark: 'bad json' }))
      if (!json.remark) {
        writeFileSync(file, JSON.stringify(json.elements))
        return json.elements
      }
      console.warn(`  ! ${metro} @ ${new URL(url).host}: ${json.remark.slice(0, 80)}`)
    } else console.warn(`  ! ${metro} @ ${new URL(url).host}: ${res?.status ?? 'timeout'}`)
    await sleep(3000 * (attempt + 1))
  }
  console.warn(`  ! gave up on ${metro}, ${st}`)
  return []
}

const clean = (s) => s?.trim().replace(/\s+/g, ' ')
const link = (u) => (u && URL_OK.test(u.trim()) ? u.trim() : u && /^[\w.-]+\.[a-z]{2,}/i.test(u.trim()) ? `https://${u.trim()}` : '')
const phone = (p) => clean(p?.split(';')[0]) ?? ''

function toGym(el, [metro, st]) {
  const t = el.tags ?? {}
  const name = clean(t.name)
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  if (!name || lat == null) return null
  const text = `${name} ${t.sport ?? ''}`
  if (!RELEVANT.test(text)) return null
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')
  const city = clean(t['addr:city']) || metro
  const state = clean(t['addr:state']) || st
  const disciplines = DISCIPLINES.filter(([, re]) => re.test(text)).map(([d]) => d)
  return {
    id: `osm-${el.type[0]}${el.id}`,
    name,
    city: `${city}, ${state}`,
    metro: `${metro}, ${st}`,
    address: [street, t['addr:unit'] && `#${t['addr:unit']}`].filter(Boolean).join(' '),
    zip: t['addr:postcode'] ?? '',
    phone: phone(t.phone ?? t['contact:phone']),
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

const all = new Map()
const queue = [...METROS]
async function worker(lane) {
  for (let m = queue.shift(); m; m = queue.shift()) {
    const els = await fetchMetro(m, lane)
    let added = 0
    for (const el of els) {
      const gym = toGym(el, m)
      if (gym && !all.has(gym.id)) {
        all.set(gym.id, gym)
        added++
      }
    }
    console.log(`${m[0]}, ${m[1]}: ${added}`)
  }
}
await Promise.all(ENDPOINTS.map((_, lane) => worker(lane)))

const gyms = [...all.values()].sort((a, b) => a.metro.localeCompare(b.metro) || a.name.localeCompare(b.name))
mkdirSync('src/data', { recursive: true })
writeFileSync('src/data/gyms.json', JSON.stringify(gyms))
writeFileSync(
  'src/data/gyms-stats.json',
  JSON.stringify({ total: gyms.length, metros: new Set(gyms.map((g) => g.metro)).size, updated: new Date().toISOString().slice(0, 10) }),
)
console.log(`\n${gyms.length} gyms across ${METROS.length} metros`)
