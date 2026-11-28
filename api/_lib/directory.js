// Shared by api/seo.js (public SEO pages) and scripts/build-sitemaps.mjs.
// Turns the compact public/data/gyms.json into states → cities → gyms with stable, crawlable URLs.

export const SITE = 'https://grapplr.org'

export const STATES = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware',
  DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota',
  MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon',
  PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
  VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
}
const BY_NAME = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v.toLowerCase(), k]))

// Discipline pages ("martial arts" is the umbrella, so it has no page of its own).
export const DISCIPLINES = {
  bjj: { name: 'BJJ', long: 'Brazilian Jiu-Jitsu (BJJ)', noun: 'BJJ gyms', grappling: true },
  mma: { name: 'MMA', long: 'MMA', noun: 'MMA gyms', grappling: true },
  'muay-thai': { name: 'Muay Thai', long: 'Muay Thai', noun: 'Muay Thai gyms' },
  boxing: { name: 'Boxing', long: 'Boxing', noun: 'boxing gyms' },
  kickboxing: { name: 'Kickboxing', long: 'Kickboxing', noun: 'kickboxing gyms' },
  wrestling: { name: 'Wrestling', long: 'Wrestling', noun: 'wrestling clubs', grappling: true },
  judo: { name: 'Judo', long: 'Judo', noun: 'judo clubs', grappling: true },
}
const DISC_SLUG = Object.fromEntries(Object.entries(DISCIPLINES).map(([slug, d]) => [d.name, slug]))

// A city needs this many gyms to be indexed; a discipline page needs this many of that discipline.
export const MIN_CITY = 2
export const MIN_DISC = 2

export const slugify = (s) =>
  String(s ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function gymSlug(name, city, st) {
  const n = slugify(name)
  const c = city && !n.includes(slugify(city)) ? `-${slugify(city)}` : ''
  return `${n}${c}${st ? `-${st.toLowerCase()}` : ''}`.slice(0, 80).replace(/-$/, '').replace(/^-/, '') || 'gym'
}

const phone = (p) => (/^\d{10}$/.test(p) ? `(${p.slice(0, 3)}) ${p.slice(3, 6)}-${p.slice(6)}` : p)
const web = (w) => (w && !/^https?:\/\//i.test(w) ? `https://${w}` : w)

function parseCity(label) {
  const parts = String(label ?? '').split(',').map((s) => s.trim())
  const tail = parts.length > 1 ? parts.pop() : parts[0]
  const st = STATES[tail?.toUpperCase()] ? tail.toUpperCase() : BY_NAME[tail?.toLowerCase()]
  const city = parts.length && parts[0] !== tail ? parts[0] : null
  return { st: st ?? null, city: st && city ? city : null }
}

export const stateUrl = (st) => `/martial-arts/${st.toLowerCase()}`
export const cityUrl = (st, citySlug, disc) => `${stateUrl(st)}/${citySlug}${disc ? `/${disc}` : ''}`
export const gymUrl = (g) => `/gym/${encodeURIComponent(g.id)}/${g.slug}`

export function buildDirectory(json) {
  const { disciplines, cities, rows } = json
  const states = new Map()
  const gyms = []
  const byId = new Map()

  for (const [id, name, cityIdx, , address, zip, tel, email, website, instagram, facebook, lat, lng, mask, hours] of rows) {
    const { st, city } = parseCity(cities[cityIdx])
    const discs = disciplines.filter((_, i) => mask & (1 << i))
    const g = {
      id,
      name,
      st,
      city,
      citySlug: city ? slugify(city) : null,
      address,
      zip,
      phone: phone(tel),
      email,
      website: web(website),
      instagram: instagram && `https://www.instagram.com/${instagram}`,
      facebook: facebook && `https://www.facebook.com/${facebook}`,
      lat,
      lng,
      hours,
      disciplines: discs,
      discSlugs: discs.map((d) => DISC_SLUG[d]).filter(Boolean),
      source: id.startsWith('ov-') ? 'overture' : 'osm',
      slug: gymSlug(name, city, st),
    }
    gyms.push(g)
    byId.set(id, g)
    if (!st) continue
    if (!states.has(st)) states.set(st, { st, name: STATES[st], cities: new Map(), gyms: [] })
    const state = states.get(st)
    state.gyms.push(g)
    if (!city) continue
    if (!state.cities.has(g.citySlug)) state.cities.set(g.citySlug, { name: city, slug: g.citySlug, st, gyms: [] })
    state.cities.get(g.citySlug).gyms.push(g)
  }

  for (const state of states.values()) {
    for (const c of state.cities.values()) {
      c.lat = c.gyms.reduce((s, g) => s + g.lat, 0) / c.gyms.length
      c.lng = c.gyms.reduce((s, g) => s + g.lng, 0) / c.gyms.length
      c.discCounts = {}
      for (const g of c.gyms) for (const d of g.discSlugs) c.discCounts[d] = (c.discCounts[d] ?? 0) + 1
      c.gyms.sort((a, b) => a.name.localeCompare(b.name))
    }
  }
  return { states, gyms, byId }
}

// Discipline pages only where they differ from the city page (otherwise they'd be duplicates).
export const discPages = (city) =>
  Object.entries(city.discCounts)
    .filter(([, n]) => n >= MIN_DISC && n < city.gyms.length)
    .map(([d]) => d)

export function milesBetween(a, b) {
  const r = (x) => (x * Math.PI) / 180
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2
  return 3958.8 * 2 * Math.asin(Math.sqrt(h))
}

export const nearest = (list, from, n, skip) =>
  list
    .filter((x) => x !== skip && x.lat != null)
    .map((x) => [x, milesBetween(from, x)])
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
