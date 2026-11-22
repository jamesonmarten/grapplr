// Builds src/data/gyms.json from OpenStreetMap (ODbL, © OpenStreetMap contributors) via the Overpass API.
// Usage: npm run gyms   (cached per metro in /tmp/grapplr-osm; delete that folder to refresh)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { METROS } from '../src/lib/metros.js'
import { overpassQuery, toGym } from '../src/lib/osm.js'

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
]
const CACHE = '/tmp/grapplr-osm'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(CACHE, { recursive: true })

function bbox(lat, lng, km = 32) {
  const dLat = km / 111
  const dLng = km / (111 * Math.cos((lat * Math.PI) / 180))
  return [lat - dLat, lng - dLng, lat + dLat, lng + dLng]
}

async function fetchMetro([metro, st, lat, lng], lane) {
  const file = `${CACHE}/${metro.replace(/\W+/g, '_')}.json`
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'))
  for (let attempt = 0; attempt < 6; attempt++) {
    const url = ENDPOINTS[(lane + attempt) % ENDPOINTS.length]
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'User-Agent': 'GrapplrDirectoryBuilder/1.0 (+https://grapplr.org)', Accept: 'application/json' },
      body: new URLSearchParams({ data: overpassQuery(bbox(lat, lng), { full: attempt < 3 }) }),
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

const all = new Map()
const queue = [...METROS]
async function worker(lane) {
  for (let m = queue.shift(); m; m = queue.shift()) {
    let added = 0
    for (const el of await fetchMetro(m, lane)) {
      const gym = toGym(el, `${m[0]}, ${m[1]}`, m[1])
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
