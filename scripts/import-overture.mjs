// Builds src/data/gyms.json by merging OpenStreetMap gyms with Overture Maps places (CDLA-Permissive-2.0).
// Prereq: /tmp/ov_us_gyms.parquet from the Overture extract (see README). Usage: node scripts/import-overture.mjs
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { METROS } from '../src/lib/metros.js'
import { applyGymOverrides } from './lib/gym-overrides.mjs'

const SKIP_STYLES = /karate|taekwondo|tae kwon do|kung fu|tai chi|aikido|kendo|ninja|hapkido|kenpo|kempo|wing chun|capoeira|fencing|yoga|dance|cheer|tang soo|shotokan|kids? academy|church|ministr|pilates|barre\b/i
const GRAPPLING = /jiu|jitsu|\bbjj\b|grappl|gracie|10th planet|\bsubmission|\bmma\b|mixed martial|\bmuay|thai box|kickbox|\bboxing\b|\bjudo\b|wrestl|\bsambo\b|\bcombat\b|\bfight(ing|ers?)?\b/i
// Places outside Overture's combat-sport categories only count when the name is unambiguous.
const STRONG_NAME = /jiu.?jitsu|ju.?jitsu|\bbjj\b|grappl|gracie|10th planet|\bmuay thai\b|\bmma\b|mixed martial|wrestling club|kickboxing|\bjudo\b|\bsambo\b/i
const TAX_DISCIPLINE = {
  brazilian_jiu_jitsu_club: 'BJJ',
  boxing_gym: 'Boxing',
  boxing_class: 'Boxing',
  kickboxing_club: 'Kickboxing',
  judo_club: 'Judo',
  wrestling_club: 'Wrestling',
  mixed_martial_arts_club: 'MMA',
  muay_thai_club: 'Muay Thai',
}
const NAME_DISCIPLINE = [
  ['BJJ', /jiu|jitsu|\bbjj\b|gracie|10th planet|grappl|\bsubmission/i],
  ['MMA', /\bmma\b|mixed martial|\bfight(ing|ers?)?\b|\bcombat\b/i],
  ['Muay Thai', /\bmuay|\bthai box/i],
  ['Boxing', /\bboxing\b/i],
  ['Kickboxing', /kickbox/i],
  ['Judo', /\bjudo\b/i],
  ['Wrestling', /wrestl/i],
]
const STATES = { Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY', 'Puerto Rico': 'PR' }
const toState = (r) => {
  const s = r?.replace(/^US-/i, '')
  return s?.length === 2 ? s.toUpperCase() : STATES[s] ?? s ?? ''
}

const miles = (a, b) => {
  const r = (d) => (d * Math.PI) / 180
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2
  return 2 * 3958.8 * Math.asin(Math.sqrt(h))
}
const norm = (s) => s.toLowerCase().replace(/brazilian|jiu[- ]?jitsu|bjj|academy|the|&|and|mma|martial arts|[^a-z0-9]/g, '')
const sameName = (a, b) => {
  const [x, y] = [norm(a), norm(b)]
  return x.length >= 4 && y.length >= 4 && (x === y || x.includes(y) || y.includes(x))
}
const titleCase = (s) => (s && s === s.toUpperCase() && s.length > 4 ? s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : s)
const phone = (p) => {
  const d = p?.replace(/[^\d]/g, '') ?? ''
  return d.length === 11 && d.startsWith('1') ? `+1 ${d.slice(1, 4)}-${d.slice(4, 7)}-${d.slice(7)}` : d.length === 10 ? `+1 ${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : p ?? ''
}
const url = (u) => (u && /^https?:\/\//i.test(u) ? u : u && /^[\w.-]+\.[a-z]{2,}/i.test(u) ? `https://${u}` : '')

const rows = JSON.parse(
  execFileSync('duckdb', ['-no-agent', '-json', '-c', `
    SELECT id, name, tax, confidence, street, city, region, zip, phones, websites, emails, socials, lat, lng
    FROM '/tmp/ov_us_gyms.parquet'
    WHERE country = 'US' AND coalesce(operating_status, 'open') <> 'permanently_closed' AND confidence >= 0.3 AND name IS NOT NULL`], { maxBuffer: 1 << 30 }).toString() || '[]',
)

const overture = []
for (const r of rows) {
  const name = titleCase(r.name.trim())
  const specific = TAX_DISCIPLINE[r.tax]
  if (SKIP_STYLES.test(name) && !GRAPPLING.test(name)) continue
  if (!specific && r.tax !== 'martial_arts_club' && r.tax !== 'self_defense_class' && !STRONG_NAME.test(name)) continue
  if (r.tax === 'self_defense_class' && !GRAPPLING.test(name)) continue
  // Generic martial-arts listings need a confident match; named grappling gyms are kept at lower confidence.
  if (!specific && !GRAPPLING.test(name) && r.confidence < 0.5) continue
  const disciplines = [...new Set([specific, ...NAME_DISCIPLINE.filter(([, re]) => re.test(name)).map(([d]) => d)].filter(Boolean))]
  const state = toState(r.region)
  const point = { lat: +r.lat.toFixed(4), lng: +r.lng.toFixed(4) }
  const near = METROS.map(([c, st, lat, lng]) => ({ label: `${c}, ${st}`, d: miles(point, { lat, lng }) })).sort((a, b) => a.d - b.d)[0]
  const socials = r.socials ?? []
  overture.push({
    id: `ov-${r.id.slice(0, 16)}`,
    name,
    city: [r.city, state].filter(Boolean).join(', '),
    metro: near.d <= 60 ? near.label : state || 'Other',
    address: r.street ?? '',
    zip: (r.zip ?? '').slice(0, 5),
    phone: phone(r.phones?.[0]),
    email: r.emails?.[0] ?? '',
    website: url(r.websites?.[0]),
    instagram: socials.find((s) => /instagram\.com/.test(s)) ?? '',
    facebook: socials.find((s) => /facebook\.com/.test(s)) ?? '',
    hours: '',
    ...point,
    disciplines: disciplines.length ? disciplines : ['Martial Arts'],
    source: 'overture',
  })
}

// Merge with the OSM directory: same place if names match within 400 m, or anything within 40 m.
const osm = JSON.parse(fs.readFileSync('data/osm-gyms.json', 'utf8'))
const merged = [...osm]
const grid = new Map()
const cell = (g) => `${Math.round(g.lat * 50)},${Math.round(g.lng * 50)}`
for (const g of merged) {
  const k = cell(g)
  grid.set(k, [...(grid.get(k) ?? []), g])
}
let dupes = 0
for (const g of overture) {
  const [cy, cx] = cell(g).split(',').map(Number)
  const nearby = []
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) nearby.push(...(grid.get(`${cy + dy},${cx + dx}`) ?? []))
  const twin = nearby.find((o) => {
    const d = miles(o, g) * 1609
    return (d < 25 && GRAPPLING.test(o.name) === GRAPPLING.test(g.name)) || (d < 400 && sameName(o.name, g.name))
  })
  if (twin) {
    dupes++
    for (const k of ['address', 'zip', 'phone', 'email', 'website', 'instagram', 'facebook']) if (!twin[k] && g[k]) twin[k] = g[k]
    continue
  }
  merged.push(g)
  const k = cell(g)
  grid.set(k, [...(grid.get(k) ?? []), g])
}

merged.sort((a, b) => a.metro.localeCompare(b.metro) || a.name.localeCompare(b.name))

// Compact row format, decoded by src/lib/directory.js.
const DISCIPLINES = ['BJJ', 'MMA', 'Boxing', 'Kickboxing', 'Muay Thai', 'Wrestling', 'Judo', 'Martial Arts']
const table = (key) => [...new Set(merged.map((g) => g[key]))]
const metros = table('metro')
const cities = table('city')
const [mi, ci] = [new Map(metros.map((v, i) => [v, i])), new Map(cities.map((v, i) => [v, i]))]
const digits = (p) => {
  const d = p.replace(/[^\d]/g, '')
  return d.length === 10 ? d : d.length === 11 && d[0] === '1' ? d.slice(1) : p
}
const strip = (v, host) => v.replace(new RegExp(`^(https?://)?(www\\.|m\\.)?${host}/`, 'i'), '').replace(/^@/, '').replace(/\/$/, '')
const packed = merged.map((g) => [
  g.id,
  g.name,
  ci.get(g.city),
  mi.get(g.metro),
  g.address,
  g.zip,
  digits(g.phone),
  g.email,
  g.website.replace(/^https:\/\/(www\.)?/i, ''),
  strip(g.instagram, 'instagram\\.com'),
  strip(g.facebook, 'facebook\\.com'),
  g.lat,
  g.lng,
  g.disciplines.reduce((m, d) => m | (1 << Math.max(0, DISCIPLINES.indexOf(d))), 0),
  g.hours,
])
fs.mkdirSync('public/data', { recursive: true })
// Gym-requested corrections (data/gym-overrides.json) win over imported data on every rebuild.
const { json: directory, applied, missing } = applyGymOverrides({ disciplines: DISCIPLINES, metros, cities, rows: packed })
if (missing.length) console.warn(`gym overrides not found in this import: ${missing.join(', ')}`)
console.log(`gym overrides applied: ${applied}`)
fs.writeFileSync('public/data/gyms.json', JSON.stringify(directory))
const states = new Set(merged.map((g) => g.city.split(', ').pop()).filter((s) => /^[A-Z]{2}$/.test(s)))
fs.writeFileSync(
  'src/data/gyms-stats.json',
  JSON.stringify({ total: merged.length, metros: metros.length, states: states.size, updated: new Date().toISOString().slice(0, 10) }),
)
console.log(`overture kept ${overture.length}, merged into OSM as duplicates ${dupes}, total ${merged.length}`)
