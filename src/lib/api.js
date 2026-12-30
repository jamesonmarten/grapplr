import { Capacitor } from '@capacitor/core'
import { assertClean } from './moderation.js'
import { isGymDemo } from './gymDemo.js'

export const isLive = !isGymDemo && Boolean(
  (import.meta.env.VITE_SUPABASE_URL || import.meta.env.NEXT_PUBLIC_SUPABASE_URL) &&
    (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
)

const base = isLive ? await import('./supabase.js') : await import('./demo.js')

// Public directory of real gyms (OpenStreetMap + Overture Maps), loaded on demand and merged with user-created gyms.
// Compact row format written by scripts/import-overture.mjs.
const phone = (p) => (/^\d{10}$/.test(p) ? `+1 ${p.slice(0, 3)}-${p.slice(3, 6)}-${p.slice(6)}` : p)
const decode = ({ disciplines, metros, cities, rows }) =>
  rows.map(([id, name, city, metro, address, zip, tel, email, website, instagram, facebook, lat, lng, mask, hours]) => ({
    id,
    name,
    city: cities[city],
    metro: metros[metro],
    address,
    zip,
    phone: phone(tel),
    email,
    website: website && !/^https?:\/\//i.test(website) ? `https://${website}` : website,
    instagram: instagram && `https://www.instagram.com/${instagram}`,
    facebook: facebook && `https://www.facebook.com/${facebook}`,
    hours,
    lat,
    lng,
    disciplines: disciplines.filter((_, i) => mask & (1 << i)),
    source: id.startsWith('ov-') ? 'overture' : 'osm',
  }))
let directory
export const loadDirectory = () =>
  (directory ??= fetch(`${import.meta.env.BASE_URL}data/gyms.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Gym directory unavailable (${r.status})`)
      return r.json()
    })
    .then(decode)
    .catch((err) => {
      directory = undefined
      throw err
    }))
const isDirectoryId = (id) => /^(osm|ov)-/.test(id ?? '')
const featuredIds = () => base.listFeatured().then((ids) => new Set(ids)).catch(() => new Set())
const API_BASE = Capacitor.isNativePlatform() ? 'https://grapplr.org' : ''

const textIn = (value) =>
  typeof value === 'string'
    ? /^(data:|https?:\/\/)/i.test(value) ? [] : [value]
    : value && typeof value === 'object'
      ? Object.values(value).flatMap(textIn)
      : []

// Every user-generated write is screened before it reaches the backend.
const screened = (fn) => (...args) => {
  assertClean(...textIn(args))
  return fn(...args)
}
const UGC_WRITES = ['saveProfile', 'createGym', 'createEvent', 'rate', 'createPost', 'addComment', 'saveSchedule', 'reportGymPrice', 'createSpot', 'requestTraining', 'sendMessage', 'claimGym', 'updateGym', 'createPerk', 'updatePerk']

const api = {
  ...base,
  ...Object.fromEntries(UGC_WRITES.filter((k) => base[k]).map((k) => [k, screened(base[k])])),
  async listGyms() {
    const [own, dir, featured] = await Promise.all([base.listGyms(), loadDirectory(), featuredIds()])
    // Claimed directory gyms are stored as small overlay docs keyed by the directory id.
    const claimed = new Map(own.filter((g) => isDirectoryId(g.id)).map((g) => [g.id, g]))
    return [
      ...own.filter((g) => !claimed.has(g.id)),
      ...dir.map((g) => (claimed.has(g.id) ? { ...g, ...claimed.get(g.id), source: 'claimed' } : g)),
    ].map((g) => (featured.has(g.id) ? { ...g, featured: true } : g))
  },
  async getGym(id) {
    const featured = await featuredIds()
    const gym = await (async () => {
      if (!isDirectoryId(id)) return base.getGym(id)
      const [own, dir] = await Promise.all([base.getGym(id), loadDirectory()])
      const listing = dir.find((g) => g.id === id)
      return listing && own ? { ...listing, ...own, source: 'claimed' } : listing ?? own
    })()
    if (!gym || !featured.has(gym.id)) return gym
    const info = await base.getFeaturedInfo?.(gym.id).catch(() => null)
    return { ...gym, featured: true, featuredPaid: info?.paid ?? false, featuredFreeUntil: info?.paid ? null : info?.freeUntil ?? null }
  },
  // Redirects to Stripe Checkout; local dev without Stripe simulates the purchase.
  async startFeaturedCheckout(gym) {
    if (isGymDemo) throw new Error('Checkout is not available in the gym demo.')
    const r = await fetch(`${API_BASE}/api/checkout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ gymId: gym.id, gymName: gym.name }),
    }).catch(() => null)
    const json = await r?.json().catch(() => ({}))
    if (r?.ok && json.url) return window.location.assign(json.url)
    if (import.meta.env.DEV && !isLive) return base.featureGym(gym.id)
    throw new Error(json?.error ?? 'Checkout is unavailable right now. Please try again.')
  },
}

export default api

export const threadIdFor = (a, b) => [a, b].sort().join('_')
